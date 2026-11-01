package main

import (
	"github.com/88250/lute"
)

// Options 与前端 Vditor 的 options.preview.markdown / options.preview.hljs
// 保持一致，便于对比「浏览器端 Vditor(Lute.js) 渲染」与「服务端 Lute(Go) 渲染」。
type Options struct {
	// —— 与 IMarkdownConfig 对齐 ——
	AutoSpace               bool   `json:"autoSpace"`
	Callout                 bool   `json:"callout"`
	InlineMath              bool   `json:"inlineMath"`
	ParagraphBeginningSpace bool   `json:"paragraphBeginningSpace"`
	FixTermTypo             bool   `json:"fixTermTypo"`
	ToC                     bool   `json:"toc"`
	Footnotes               bool   `json:"footnotes"`
	Sanitize                bool   `json:"sanitize"`
	LinkBase                string `json:"linkBase"`
	LinkPrefix              string `json:"linkPrefix"`
	ListStyle               bool   `json:"listStyle"`
	Mark                    bool   `json:"mark"`
	GFMAutoLink             bool   `json:"gfmAutoLink"`
	Sup                     bool   `json:"sup"`
	Sub                     bool   `json:"sub"`
	CodeBlockPreview        bool   `json:"codeBlockPreview"`
	MathBlockPreview        bool   `json:"mathBlockPreview"`

	// —— 与 IHljs 对齐 ——
	CodeHighlight  bool   `json:"codeHighlight"`
	CodeLineNumber bool   `json:"codeLineNumber"`
	CodeStyle      string `json:"codeStyle"`

	// —— 其它渲染开关 ——
	HeadingID           bool   `json:"headingId"`
	HeadingAnchor       bool   `json:"headingAnchor"`
	Emoji               bool   `json:"emoji"`
	EmojiSite           string `json:"emojiSite"`
	ImageLazyLoad       string `json:"imageLazyLoad"`
	SoftBreak2HardBreak bool   `json:"softBreak2HardBreak"`
	GFMTable            bool   `json:"gfmTable"`
	GFMTaskListItem     bool   `json:"gfmTaskListItem"`
	GFMStrikethrough    bool   `json:"gfmStrikethrough"`
	YamlFrontMatter     bool   `json:"yamlFrontMatter"`
	Setext              bool   `json:"setext"`
	IndentCodeBlock     bool   `json:"indentCodeBlock"`
	HTMLTag2TextMark    bool   `json:"htmlTag2TextMark"`
}

// defaultOptions 返回与 Vditor 默认值一致的选项，
// 请求体里未出现的字段保持默认值，显式传 false 才会关闭。
func defaultOptions() Options {
	return Options{
		AutoSpace:               false,
		Callout:                 true,
		InlineMath:              true,
		ParagraphBeginningSpace: false,
		FixTermTypo:             false,
		ToC:                     false,
		Footnotes:               true,
		Sanitize:                true,
		LinkBase:                "",
		LinkPrefix:              "",
		ListStyle:               false,
		Mark:                    true,
		GFMAutoLink:             true,
		Sup:                     true,
		Sub:                     true,
		CodeBlockPreview:        true,
		MathBlockPreview:        true,

		CodeHighlight:  true,
		CodeLineNumber: false,
		CodeStyle:      "github",

		HeadingID:           true,
		HeadingAnchor:       true,
		Emoji:               true,
		EmojiSite:           "/vditor/images/emoji",
		SoftBreak2HardBreak: false,
		GFMTable:            true,
		GFMTaskListItem:     true,
		GFMStrikethrough:    true,
		YamlFrontMatter:     true,
		Setext:              true,
		IndentCodeBlock:     true,
		HTMLTag2TextMark:    true,
	}
}

// newLute 按选项构造一个 Lute 实例。
func newLute(o Options) *lute.Lute {
	l := lute.New()
	l.SetGFMTable(o.GFMTable)
	l.SetGFMTaskListItem(o.GFMTaskListItem)
	l.SetGFMStrikethrough(o.GFMStrikethrough)
	l.SetGFMAutoLink(o.GFMAutoLink)
	l.SetFootnotes(o.Footnotes)
	l.SetToC(o.ToC)
	l.SetHeadingID(o.HeadingID)
	l.SetHeadingAnchor(o.HeadingAnchor)
	l.SetAutoSpace(o.AutoSpace)
	l.SetFixTermTypo(o.FixTermTypo)
	l.SetEmoji(o.Emoji)
	l.SetEmojiSite(o.EmojiSite)
	l.SetInlineMath(o.InlineMath)
	l.SetMark(o.Mark)
	l.SetSup(o.Sup)
	l.SetSub(o.Sub)
	l.SetCallout(o.Callout)
	l.SetSanitize(o.Sanitize)
	l.SetLinkBase(o.LinkBase)
	l.SetLinkPrefix(o.LinkPrefix)
	l.SetRenderListStyle(o.ListStyle)
	l.SetYamlFrontMatter(o.YamlFrontMatter)
	l.SetSetext(o.Setext)
	l.SetIndentCodeBlock(o.IndentCodeBlock)
	l.SetHTMLTag2TextMark(o.HTMLTag2TextMark)
	l.SetChineseParagraphBeginningSpace(o.ParagraphBeginningSpace)
	l.SetSoftBreak2HardBreak(o.SoftBreak2HardBreak)
	l.SetCodeSyntaxHighlight(o.CodeHighlight)
	l.SetCodeSyntaxHighlightLineNum(o.CodeLineNumber)
	l.SetCodeSyntaxHighlightStyleName(o.CodeStyle)
	l.SetImageLazyLoading(o.ImageLazyLoad)
	l.SetVditorCodeBlockPreview(o.CodeBlockPreview)
	l.SetVditorMathBlockPreview(o.MathBlockPreview)
	return l
}
