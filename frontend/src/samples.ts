/** 主编辑器默认内容：覆盖 Vditor 工具栏与渲染能力的常用语法 */
export const MAIN_MD = `# Vditor × Lute 能力总览

> 这里是**主编辑器**：三种编辑模式、完整工具栏、大纲、字数统计、缓存、图片上传全部对接本仓库的 Go 后端。
> 试试拖拽图片、粘贴截图，或者点击工具栏的「Emoji」「插入表格」。

## 文本样式

**粗体**、*斜体*、~~删除线~~、\`行内代码\`、==高亮标记==、H~2~O 下标、E=mc^2^ 上标、[Vditor 官网](https://b3log.org/vditor)、<kbd>Ctrl</kbd>+<kbd>K</kbd>。

## 列表与任务

- 无序列表
  - 嵌套项
    - 再嵌一层
- [x] 已完成的任务
- [ ] 待处理的任务

1. 有序列表
2. 第二项
   1. 嵌套的有序项

## 表格

| 能力 | 客户端 Vditor | 服务端 Lute |
| --- | :---: | ---: |
| Markdown → HTML | ✅ | ✅ |
| HTML → Markdown | ✅ | ✅ |
| Markdown 格式化 | ✅ | ✅ |
| 数学 / 图表 | ✅ | ❌（交给前端渲染） |

## 代码块

\`\`\`ts
interface Demo {
  name: string;
  version: string;
}

export const demo: Demo = { name: "vditor-lute-demo", version: "1.0.0" };
\`\`\`

\`\`\`go
func main() {
    html := lute.New().MarkdownStr("demo.md", "# Hello Lute")
    fmt.Println(html)
}
\`\`\`

## 数学公式

行内公式 $E = mc^2$，行间公式：

$$
\\int_0^1 x^2 \\, dx = \\frac{1}{3}
$$

## 图形渲染

\`\`\`mermaid
graph LR
  A[Markdown] --> B[Vditor]
  B --> C[Lute Go]
  B --> D[浏览器渲染]
\`\`\`

## 提示块与引用

> [!NOTE]
> Vditor 支持 Callout 提示块，本质是 Lute 的 Callout 语法。

> 这是一段普通引用，用来对比样式差异。

## 脚注

Vditor 的输出基于 Lute，与 Go 后端完全同源[^1]。

[^1]: 前端使用 Lute 的 WebAssembly / JavaScript 版本，后端使用 Go 版本。
`;

/** 渲染能力视图：把 Vditor 支持的渲染引擎一次性铺开 */
export const RENDER_MD = `# 渲染引擎矩阵

> 下面每一个代码块都对应 Vditor 的一个渲染引擎，全部由本地静态资源驱动（\`options.cdn = "/vditor"\`）。

## 图表：ECharts

\`\`\`echarts
{
  "title": { "text": "渲染耗时（ms）" },
  "tooltip": {},
  "xAxis": { "type": "category", "data": ["Vditor.preview", "Lute（Go）"] },
  "yAxis": { "type": "value" },
  "series": [{ "type": "bar", "data": [38, 4], "itemStyle": { "color": "#2f6fed" } }]
}
\`\`\`

## 流程图：Mermaid

\`\`\`mermaid
graph TD
  A[输入 Markdown] --> B{模式}
  B -->|ir| C[即时渲染]
  B -->|sv| D[分屏预览]
  B -->|wysiwyg| E[所见即所得]
  C --> F[Lute 解析]
  D --> F
  E --> F
\`\`\`

## 时序图：Mermaid

\`\`\`mermaid
sequenceDiagram
  participant U as 用户
  participant V as Vditor
  participant G as Go 后端
  U->>V: 输入 Markdown
  V->>G: POST /api/lute/md2html
  G-->>V: HTML
  V-->>U: 预览渲染
\`\`\`

## 脑图：mindmap

\`\`\`mindmap
- Vditor
  - 编辑
    - ir
    - sv
    - wysiwyg
  - 渲染
    - 数学公式
    - 图表
\`\`\`

## 思维导图：markmap

\`\`\`markmap
# Markdown 生态
## Vditor
## Lute
## 后端
\`\`\`

## Graphviz

\`\`\`graphviz
digraph G {
  rankdir=LR;
  Markdown -> Vditor;
  Vditor -> Lute;
  Lute -> HTML;
}
\`\`\`

## 流程图：flowchart.js

\`\`\`flowchart
st=>start: 开始
op1=>operation: 编辑 Markdown
cond=>condition: 是否合法?
op2=>operation: 渲染
e=>end: 结束
st->op1->cond
cond(yes)->op2->e
cond(no)->op1
\`\`\`

## 五线谱：abcjs

\`\`\`abc
X:1
T:小星星
M:4/4
L:1/4
K:C
C C G G A A G2 F F E E D D C2
\`\`\`

## 数字波形：wavedrom

\`\`\`wavedrom
{ "signal": [{ "name": "clk", "wave": "p......." }, { "name": "data", "wave": "x.3.4.x.", "data": ["head", "body", "tail"] }] }
\`\`\`

## 数学公式

行内 $\\alpha + \\beta$，行间：

$$
f(x) = \\frac{1}{\\sigma\\sqrt{2\\pi}} e^{-\\frac{(x-\\mu)^2}{2\\sigma^2}}
$$

## 代码高亮

\`\`\`python
def word_count(text: str) -> dict[str, int]:
    return {w: text.split().count(w) for w in set(text.split())}
\`\`\`

## 目录

[TOC]
`;

/** 后端工具台默认入参 */
export const TOOLS_MD = `# Lute 工具台

在左侧粘贴任意 Markdown，然后点击右侧按钮调用 Go 后端。

- 支持 **md2html** / **html2md** / **format**
- 支持 **vditor-dom**（ir / sv / wysiwyg 三套 DOM）
- 支持 **spin**（输入态 DOM → 渲染态 DOM）
- 支持 **outline**（目录 + 字数）与 **AST JSON**

\`\`\`js
const vditor = new Vditor("editor", { mode: "ir" });
\`\`\`

> 试试把这段文字的标题层级改一改，再点「提取目录」。
`;
