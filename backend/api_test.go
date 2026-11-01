package main

import (
	"bytes"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func newTestApp(t *testing.T) http.Handler {
	t.Helper()
	dir := t.TempDir()
	st, err := newStore(filepath.Join(dir, "data"))
	if err != nil {
		t.Fatalf("newStore: %v", err)
	}
	uploadDir := filepath.Join(dir, "uploads")
	if err = os.MkdirAll(uploadDir, 0o755); err != nil {
		t.Fatalf("mkdir: %v", err)
	}
	a := &app{store: st, webDir: filepath.Join(dir, "dist"), uploadDir: uploadDir}
	return a.routes()
}

func do(t *testing.T, h http.Handler, method, path string, body any) (int, map[string]any) {
	t.Helper()
	var buf bytes.Buffer
	if body != nil {
		if err := json.NewEncoder(&buf).Encode(body); err != nil {
			t.Fatalf("encode: %v", err)
		}
	}
	req := httptest.NewRequest(method, path, &buf)
	req.Header.Set("Content-Type", "application/json")
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)
	out := map[string]any{}
	_ = json.Unmarshal(rec.Body.Bytes(), &out)
	return rec.Code, out
}

const sampleMD = "# 标题\n\n段落 **加粗** 与 `code`，公式 $a^2+b^2=c^2$，任务列表：\n\n- [x] 完成\n\n| a | b |\n| - | - |\n| 1 | 2 |\n"

func TestHealth(t *testing.T) {
	code, out := do(t, newTestApp(t), "GET", "/api/health", nil)
	if code != http.StatusOK || out["status"] != "ok" {
		t.Fatalf("health: %d %v", code, out)
	}
	if out["lute"] == "" || out["lute"] == "unknown" {
		t.Fatalf("expected lute version, got %v", out["lute"])
	}
}

func TestMd2HTML(t *testing.T) {
	code, out := do(t, newTestApp(t), "POST", "/api/lute/md2html", map[string]any{"markdown": sampleMD})
	if code != http.StatusOK {
		t.Fatalf("md2html: %d %v", code, out)
	}
	html, _ := out["html"].(string)
	for _, want := range []string{"<h1", "<strong>加粗</strong>", "<table>", "vditor-task"} {
		if !strings.Contains(html, want) {
			t.Fatalf("html 缺少 %q:\n%s", want, html)
		}
	}
}

func TestOptionsApply(t *testing.T) {
	// autoSpace 默认关闭；显式打开后中英文之间应插入空格
	md := map[string]any{"markdown": "中文English混排"}
	_, off := do(t, newTestApp(t), "POST", "/api/lute/md2html", md)
	md["options"] = map[string]any{"autoSpace": true, "sanitize": false}
	_, on := do(t, newTestApp(t), "POST", "/api/lute/md2html", md)
	if off["html"] == on["html"] {
		t.Fatalf("autoSpace 选项未生效: %v vs %v", off["html"], on["html"])
	}
}

func TestHTML2MdAndFormat(t *testing.T) {
	h := newTestApp(t)
	code, out := do(t, h, "POST", "/api/lute/html2md", map[string]any{"html": "<h2>你好</h2><p><em>斜体</em></p>"})
	if code != http.StatusOK || !strings.Contains(out["markdown"].(string), "## 你好") {
		t.Fatalf("html2md: %d %v", code, out)
	}
	code, out = do(t, h, "POST", "/api/lute/format", map[string]any{"markdown": "#   标题\n\n\n文本"})
	if code != http.StatusOK || !strings.Contains(out["markdown"].(string), "# 标题") {
		t.Fatalf("format: %d %v", code, out)
	}
}

func TestVditorDOMAndSpin(t *testing.T) {
	h := newTestApp(t)
	for _, mode := range []string{"ir", "wysiwyg", "sv"} {
		code, out := do(t, h, "POST", "/api/lute/vditor-dom", map[string]any{"markdown": sampleMD, "mode": mode})
		if code != http.StatusOK || out["html"] == "" {
			t.Fatalf("vditor-dom %s: %d %v", mode, code, out)
		}
	}
	code, out := do(t, h, "POST", "/api/lute/spin", map[string]any{"markdown": "*来*", "mode": "sv"})
	if code != http.StatusOK || !strings.Contains(out["html"].(string), `class="em"`) {
		t.Fatalf("spin sv: %d %v", code, out)
	}
}

func TestOutlineAndJSON(t *testing.T) {
	h := newTestApp(t)
	code, out := do(t, h, "POST", "/api/lute/outline", map[string]any{"markdown": "## 二级\n\n### 三级 ##\n\n正文内容"})
	if code != http.StatusOK {
		t.Fatalf("outline: %d %v", code, out)
	}
	ol, _ := out["outline"].([]any)
	if len(ol) != 2 {
		t.Fatalf("outline 数量错误: %v", out["outline"])
	}
	first := ol[0].(map[string]any)
	if first["text"] != "二级" || first["level"] != float64(2) || first["id"] == "" {
		t.Fatalf("outline 内容错误: %v", first)
	}
	code, out = do(t, h, "POST", "/api/lute/json", map[string]any{"markdown": "# t"})
	if code != http.StatusOK || !strings.Contains(out["json"].(string), `"Type":"NodeHeading"`) {
		t.Fatalf("json: %d %v", code, out)
	}
}

func TestDocsCRUD(t *testing.T) {
	h := newTestApp(t)
	code, out := do(t, h, "POST", "/api/docs", map[string]any{"name": "测试文档", "markdown": "# hi"})
	if code != http.StatusOK {
		t.Fatalf("create: %d %v", code, out)
	}
	id := out["id"].(string)

	code, out = do(t, h, "GET", "/api/docs/"+id, nil)
	if code != http.StatusOK || out["name"] != "测试文档" {
		t.Fatalf("get: %d %v", code, out)
	}
	code, _ = do(t, h, "PUT", "/api/docs/"+id, map[string]any{"name": "改名", "markdown": "# hi2"})
	if code != http.StatusOK {
		t.Fatalf("update: %d", code)
	}
	code, out = do(t, h, "GET", "/api/docs", nil)
	if code != http.StatusOK || len(out["docs"].([]any)) != 1 {
		t.Fatalf("list: %d %v", code, out)
	}
	if code, _ = do(t, h, "DELETE", "/api/docs/"+id, nil); code != http.StatusOK {
		t.Fatalf("delete: %d", code)
	}
	if code, _ = do(t, h, "GET", "/api/docs/"+id, nil); code != http.StatusNotFound {
		t.Fatalf("删除后应 404, got %d", code)
	}
}

func TestUpload(t *testing.T) {
	h := newTestApp(t)
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	fw, err := mw.CreateFormFile("file[]", "a.png")
	if err != nil {
		t.Fatal(err)
	}
	_, _ = fw.Write([]byte("fake-png"))
	_ = mw.Close()

	req := httptest.NewRequest("POST", "/api/upload", &buf)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	rec := httptest.NewRecorder()
	h.ServeHTTP(rec, req)

	if rec.Code != http.StatusOK {
		t.Fatalf("upload: %d", rec.Code)
	}
	out := map[string]any{}
	_ = json.Unmarshal(rec.Body.Bytes(), &out)
	data := out["data"].(map[string]any)
	succ := data["succMap"].(map[string]any)
	url, _ := succ["a.png"].(string)
	if !strings.HasPrefix(url, "/uploads/") {
		t.Fatalf("上传返回错误: %v", out)
	}
	if code, _ := do(t, h, "GET", url, nil); code != http.StatusOK {
		t.Fatalf("上传文件不可访问: %d", code)
	}
}

func TestExport(t *testing.T) {
	h := newTestApp(t)
	code, _ := do(t, h, "POST", "/api/export", map[string]any{"name": "doc", "markdown": "# t", "format": "md"})
	if code != http.StatusOK {
		t.Fatalf("export md: %d", code)
	}
}

