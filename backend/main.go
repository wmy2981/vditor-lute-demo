package main

import (
	"log"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"runtime/debug"
	"strings"
	"time"
)

type app struct {
	store     *store
	webDir    string
	uploadDir string
}

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func (a *app) routes() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /api/health", a.handleHealth)

	mux.HandleFunc("POST /api/lute/md2html", a.handleMd2HTML)
	mux.HandleFunc("POST /api/lute/html2md", a.handleHTML2MD)
	mux.HandleFunc("POST /api/lute/format", a.handleFormat)
	mux.HandleFunc("POST /api/lute/vditor-dom", a.handleVditorDOM)
	mux.HandleFunc("POST /api/lute/spin", a.handleSpin)
	mux.HandleFunc("POST /api/lute/json", a.handleJSON)
	mux.HandleFunc("POST /api/lute/echarts", a.handleECharts)
	mux.HandleFunc("POST /api/lute/outline", a.handleOutline)
	mux.HandleFunc("GET /api/lute/emojis", a.handleEmojis)

	mux.HandleFunc("GET /api/docs", a.handleDocsList)
	mux.HandleFunc("POST /api/docs", a.handleDocCreate)
	mux.HandleFunc("GET /api/docs/{id}", a.handleDocGet)
	mux.HandleFunc("PUT /api/docs/{id}", a.handleDocUpdate)
	mux.HandleFunc("DELETE /api/docs/{id}", a.handleDocDelete)

	mux.HandleFunc("POST /api/upload", a.handleUpload)
	mux.HandleFunc("POST /api/export", a.handleExport)

	// 上传文件与前端构建产物
	mux.Handle("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(http.Dir(a.uploadDir))))
	if st, err := os.Stat(a.webDir); err == nil && st.IsDir() {
		fs := http.FileServer(http.Dir(a.webDir))
		mux.HandleFunc("GET /", func(w http.ResponseWriter, r *http.Request) {
			// SPA 兜底：未知路径交给 index.html
			if p := filepath.Join(a.webDir, filepath.FromSlash(strings.TrimPrefix(r.URL.Path, "/"))); r.URL.Path != "/" {
				if fi, err := os.Stat(p); err != nil || fi.IsDir() {
					http.ServeFile(w, r, filepath.Join(a.webDir, "index.html"))
					return
				}
			}
			fs.ServeHTTP(w, r)
		})
		log.Printf("静态目录: %s", a.webDir)
	} else {
		log.Printf("未找到前端构建产物 %s（开发时请用 vite dev server 访问页面）", a.webDir)
	}

	return withCORS(mux)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		w.Header().Set("Access-Control-Allow-Methods", "GET,POST,PUT,DELETE,OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Content-Type,X-Upload-Token")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

func luteVersion() string {
	if info, ok := debug.ReadBuildInfo(); ok {
		for _, d := range info.Deps {
			if d.Path == "github.com/88250/lute" {
				return d.Version
			}
		}
	}
	return "unknown"
}

func (a *app) handleHealth(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{
		"status":     "ok",
		"lute":       luteVersion(),
		"go":         runtime.Version(),
		"docs":       len(a.store.list()),
		"serverTime": time.Now().Format(time.RFC3339),
	})
}

func main() {
	port := env("PORT", "8080")
	webDir := env("WEB_DIR", filepath.Join("..", "frontend", "dist"))
	uploadDir := env("UPLOAD_DIR", filepath.Join("data", "uploads"))

	if err := os.MkdirAll(uploadDir, 0o755); err != nil {
		log.Fatalf("创建上传目录失败: %v", err)
	}
	st, err := newStore(env("DATA_DIR", "data"))
	if err != nil {
		log.Fatalf("加载数据失败: %v", err)
	}

	a := &app{store: st, webDir: webDir, uploadDir: uploadDir}
	srv := &http.Server{Addr: ":" + port, Handler: a.routes()}
	log.Printf("Vditor + Lute demo 后端启动: http://127.0.0.1:%s (Lute %s)", port, luteVersion())
	log.Fatal(srv.ListenAndServe())
}
