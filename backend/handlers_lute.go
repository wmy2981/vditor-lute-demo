package main

import (
	"encoding/json"
	"io"
	"net/http"
	"regexp"
	"strings"
	"time"
	"unicode"

	"github.com/88250/lute"
)

type mdReq struct {
	Markdown string `json:"markdown"`
	HTML     string `json:"html"`
	Mode     string `json:"mode"` // ir | wysiwyg | sv
	// Options 允许只传部分字段：未出现的字段沿用默认值
	Options json.RawMessage `json:"options"`
}

func (a *app) options(r *mdReq) Options {
	o := defaultOptions()
	if len(r.Options) > 0 && string(r.Options) != "null" {
		_ = json.Unmarshal(r.Options, &o)
	}
	return o
}

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func fail(w http.ResponseWriter, status int, msg string) {
	writeJSON(w, status, map[string]string{"error": msg})
}

func decode(r *http.Request, v any) error {
	return json.NewDecoder(io.LimitReader(r.Body, 64<<20)).Decode(v)
}

// POST /api/lute/md2html —— Markdown 转 HTML（服务端渲染）
func (a *app) handleMd2HTML(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	start := time.Now()
	html := newLute(a.options(&req)).MarkdownStr("demo.md", req.Markdown)
	writeJSON(w, http.StatusOK, map[string]any{
		"html": html,
		"cost": time.Since(start).String(),
	})
}

// POST /api/lute/html2md —— HTML 转 Markdown
func (a *app) handleHTML2MD(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	md := newLute(a.options(&req)).HTML2Md(req.HTML)
	writeJSON(w, http.StatusOK, map[string]any{"markdown": md})
}

// POST /api/lute/format —— 格式化 Markdown（统一标记符、空行等）
func (a *app) handleFormat(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"markdown": newLute(a.options(&req)).FormatStr("demo.md", req.Markdown),
	})
}

// POST /api/lute/vditor-dom —— Markdown 转 Vditor 三模式 DOM
func (a *app) handleVditorDOM(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	l := newLute(a.options(&req))
	var html string
	switch req.Mode {
	case "ir":
		l.SetVditorIR(true)
		html = l.Md2VditorIRDOM(req.Markdown)
	case "sv":
		l.SetVditorSV(true)
		html = l.Md2VditorSVDOM(req.Markdown)
	default:
		l.SetVditorWYSIWYG(true)
		html = l.Md2VditorDOM(req.Markdown)
	}
	writeJSON(w, http.StatusOK, map[string]any{"html": html, "mode": req.Mode})
}

// POST /api/lute/spin —— Lute 自旋：把「输入中的 DOM/Markdown」变成「渲染后的 DOM」
func (a *app) handleSpin(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	l := newLute(a.options(&req))
	var out string
	switch req.Mode {
	case "sv":
		l.SetVditorSV(true)
		out = l.SpinVditorSVDOM(req.Markdown)
	case "ir":
		l.SetVditorIR(true)
		out = l.SpinVditorIRDOM(req.HTML)
	default:
		l.SetVditorWYSIWYG(true)
		out = l.SpinVditorDOM(req.HTML)
	}
	writeJSON(w, http.StatusOK, map[string]any{"html": out, "mode": req.Mode})
}

// POST /api/lute/json —— Markdown 转 AST JSON
func (a *app) handleJSON(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"json": newLute(a.options(&req)).RenderJSON(req.Markdown)})
}

// POST /api/lute/echarts —— 代码块里的 echarts 配置转 JSON（Vditor 图表实现依赖它）
func (a *app) handleECharts(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{"json": newLute(a.options(&req)).RenderEChartsJSON(req.Markdown)})
}

var (
	reHeading = regexp.MustCompile(`(?is)<h([1-6])([^>]*)>(.*?)</h[1-6]>`)
	reHeadingID = regexp.MustCompile(`(?i)id="([^"]*)"`)
	reTag     = regexp.MustCompile(`(?s)<[^>]+>`)
)

type outlineNode struct {
	Level int    `json:"level"`
	ID    string `json:"id"`
	Text  string `json:"text"`
}

// POST /api/lute/outline —— 提取目录 + 字数统计
func (a *app) handleOutline(w http.ResponseWriter, r *http.Request) {
	var req mdReq
	if err := decode(r, &req); err != nil {
		fail(w, http.StatusBadRequest, "请求体解析失败: "+err.Error())
		return
	}
	o := a.options(&req)
	o.ToC, o.HeadingID = true, true
	html := newLute(o).MarkdownStr("demo.md", req.Markdown)

	nodes := []outlineNode{}
	for _, m := range reHeading.FindAllStringSubmatch(html, -1) {
		text := strings.TrimSpace(reTag.ReplaceAllString(m[3], ""))
		id := ""
		if idm := reHeadingID.FindStringSubmatch(m[2]); idm != nil {
			id = idm[1]
		}
		nodes = append(nodes, outlineNode{
			Level: int(m[1][0] - '0'),
			ID:    id,
			Text:  text,
		})
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"outline": nodes,
		"count":   countWords(req.Markdown),
	})
}

// countWords 统计 Markdown 文本的字符数（去掉空白与标记符影响后的近似值）。
func countWords(md string) map[string]int {
	clean := reTag.ReplaceAllString(md, " ")
	total, cjk, word := 0, 0, 0
	for _, r := range clean {
		if unicode.IsSpace(r) {
			continue
		}
		total++
		if unicode.Is(unicode.Han, r) {
			cjk++
		}
	}
	for _, f := range strings.Fields(clean) {
		if !hasHan(f) {
			word++
		}
	}
	return map[string]int{"chars": total, "cjk": cjk, "words": word}
}

func hasHan(s string) bool {
	for _, r := range s {
		if unicode.Is(unicode.Han, r) {
			return true
		}
	}
	return false
}

// GET /api/lute/emojis —— 内置表情对照表，可用于 Vditor options.hint.emoji
func (a *app) handleEmojis(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, map[string]any{"emojis": lute.New().GetEmojis()})
}
