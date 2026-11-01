package main

import (
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"sync"
	"time"
)

// Doc 是一篇被服务端持久化的 Markdown 文档。
type Doc struct {
	ID       string `json:"id"`
	Name     string `json:"name"`
	Markdown string `json:"markdown"`
	Updated  string `json:"updated"`
}

type store struct {
	mu   sync.Mutex
	path string
	docs map[string]*Doc
}

func newStore(dataDir string) (*store, error) {
	if err := os.MkdirAll(dataDir, 0o755); err != nil {
		return nil, err
	}
	s := &store{path: filepath.Join(dataDir, "docs.json"), docs: map[string]*Doc{}}
	b, err := os.ReadFile(s.path)
	if err != nil {
		if os.IsNotExist(err) {
			return s, nil
		}
		return nil, err
	}
	if err = json.Unmarshal(b, &s.docs); err != nil {
		return nil, err
	}
	return s, nil
}

// flush 落盘，调用方需自行持有锁。
func (s *store) flush() error {
	b, err := json.MarshalIndent(s.docs, "", "  ")
	if err != nil {
		return err
	}
	return os.WriteFile(s.path, b, 0o644)
}

func (s *store) list() []*Doc {
	s.mu.Lock()
	defer s.mu.Unlock()
	docs := make([]*Doc, 0, len(s.docs))
	for _, d := range s.docs {
		docs = append(docs, d)
	}
	sort.Slice(docs, func(i, j int) bool { return docs[i].Updated > docs[j].Updated })
	return docs
}

func (s *store) get(id string) (*Doc, bool) {
	s.mu.Lock()
	defer s.mu.Unlock()
	d, ok := s.docs[id]
	return d, ok
}

func (s *store) put(d *Doc) (string, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	d.Updated = time.Now().Format(time.RFC3339)
	if d.ID == "" {
		d.ID = randHex(6)
	} else if _, ok := s.docs[d.ID]; !ok {
		return "", os.ErrNotExist
	}
	s.docs[d.ID] = d
	return d.ID, s.flush()
}

func (s *store) remove(id string) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	delete(s.docs, id)
	return s.flush()
}

func randHex(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

// GET /api/docs
func (a *app) handleDocsList(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"docs": a.store.list()})
}

// POST /api/docs
func (a *app) handleDocCreate(w http.ResponseWriter, r *http.Request) {
	var d Doc
	if err := decode(r, &d); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	if strings.TrimSpace(d.Name) == "" {
		d.Name = "未命名文档"
	}
	d.ID = ""
	id, err := a.store.put(&d)
	if err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"id": id})
}

// GET /api/docs/{id}
func (a *app) handleDocGet(w http.ResponseWriter, r *http.Request) {
	d, ok := a.store.get(r.PathValue("id"))
	if !ok {
		fail(w, http.StatusNotFound, "文档不存在")
		return
	}
	writeJSON(w, http.StatusOK, d)
}

// PUT /api/docs/{id}
func (a *app) handleDocUpdate(w http.ResponseWriter, r *http.Request) {
	var d Doc
	if err := decode(r, &d); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	d.ID = r.PathValue("id")
	if _, err := a.store.put(&d); err != nil {
		fail(w, http.StatusNotFound, "文档不存在")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"id": d.ID, "updated": d.Updated})
}

// DELETE /api/docs/{id}
func (a *app) handleDocDelete(w http.ResponseWriter, r *http.Request) {
	if err := a.store.remove(r.PathValue("id")); err != nil {
		fail(w, http.StatusInternalServerError, err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"ok": true})
}

// POST /api/export —— 使用服务端 Lute 生成可下载的 HTML / Markdown 文件
func (a *app) handleExport(w http.ResponseWriter, r *http.Request) {
	var req struct {
		Name     string          `json:"name"`
		Markdown string          `json:"markdown"`
		Format   string          `json:"format"` // html | md
		Options  json.RawMessage `json:"options"`
	}
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	name := strings.TrimSpace(req.Name)
	if name == "" {
		name = "vditor-export"
	}
	name = strings.NewReplacer("/", "-", "\\", "-", ":", "-").Replace(name)

	switch req.Format {
	case "md":
		w.Header().Set("Content-Type", "text/markdown; charset=utf-8")
		w.Header().Set("Content-Disposition", `attachment; filename="`+name+`.md"`)
		_, _ = w.Write([]byte(newLute(a.options(&mdReq{Options: req.Options})).FormatStr(name+".md", req.Markdown)))
	default:
		o := a.options(&mdReq{Options: req.Options})
		body := newLute(o).MarkdownStr(name+".md", req.Markdown)
		w.Header().Set("Content-Type", "text/html; charset=utf-8")
		w.Header().Set("Content-Disposition", `attachment; filename="`+name+`.html"`)
		_, _ = w.Write([]byte(`<!DOCTYPE html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>` + name + `</title>
<style>body{max-width:820px;margin:40px auto;padding:0 16px;font:16px/1.7 -apple-system,"Segoe UI",Roboto,"Noto Sans SC",sans-serif;color:#1f2328}pre{background:#f6f8fa;padding:12px;overflow:auto;border-radius:6px}table{border-collapse:collapse}td,th{border:1px solid #d0d7de;padding:6px 12px}</style>
</head><body>` + body + `</body></html>`))
	}
}

// POST /api/upload —— 图片上传，返回 Vditor 约定的响应格式
func (a *app) handleUpload(w http.ResponseWriter, r *http.Request) {
	if err := r.ParseMultipartForm(64 << 20); err != nil {
		writeJSON(w, http.StatusOK, map[string]any{
			"msg": "上传失败: " + err.Error(), "code": 1,
			"data": map[string]any{"errFiles": []string{}, "succMap": map[string]string{}},
		})
		return
	}
	files := r.MultipartForm.File["file[]"]
	if len(files) == 0 {
		files = r.MultipartForm.File["file"]
	}
	succMap := map[string]string{}
	errFiles := []string{}
	for _, fh := range files {
		f, err := fh.Open()
		if err != nil {
			errFiles = append(errFiles, fh.Filename)
			continue
		}
		name := time.Now().Format("20060102150405") + "-" + randHex(4) + strings.ToLower(filepath.Ext(fh.Filename))
		dst, err := os.Create(filepath.Join(a.uploadDir, name))
		if err == nil {
			_, err = dst.ReadFrom(f)
			_ = dst.Close()
		}
		_ = f.Close()
		if err != nil {
			errFiles = append(errFiles, fh.Filename)
			continue
		}
		succMap[fh.Filename] = "/uploads/" + name
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"msg": "", "code": 0,
		"data": map[string]any{"errFiles": errFiles, "succMap": succMap},
	})
}
