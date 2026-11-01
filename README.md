# Vditor × Lute Demo

一个用 **TypeScript（Vite）前端 + Go 后端** 搭的 Markdown 编辑 / 渲染演示项目：
前端是 [Vditor](https://github.com/Vanessa219/vditor)（`4.0.1`），后端是 [Lute](https://github.com/88250/lute)（`v1.7.8`）——两者同源，所以可以直观对比「浏览器端渲染」与「服务端渲染」的差异。

## 快速开始

```bash
# 1. 后端（默认 :8080，同时托管 frontend/dist）
cd backend
go run .

# 2. 前端开发服务器（默认 :5173，/api 与 /uploads 已代理到后端）
cd frontend
pnpm install
pnpm dev
```

生产模式：`cd frontend && pnpm build`，前端产物由 Go 服务一并托管，浏览器访问 <http://127.0.0.1:8080> 即可。

```bash
cd backend && go test ./...   # 后端接口测试（9 组）
cd frontend && pnpm build     # tsc 类型检查 + vite 构建
```

> 静态资源：`pnpm dev` / `pnpm build` 之前会执行 `scripts/copy-vditor.mjs`，把 `node_modules/vditor/dist`
> 复制到 `frontend/public/vditor/dist`。Vditor 的所有懒加载资源（KaTeX、MathJax、Mermaid、ECharts、
> Graphviz、abcjs、markmap、flowchart、wavedrom、icons、i18n）因此全部走本地，配合 `options.cdn = "/vditor"`
> 使用，不依赖外网 CDN。

## 目录结构

```
backend/
  main.go            # 启动、路由、CORS、静态托管
  lute_engine.go     # Lute 选项结构体 + 构造（与前端 Vditor markdown 选项同名）
  handlers_lute.go   # md2html / html2md / format / vditor-dom / spin / outline / json / echarts / emojis
  docs.go            # 文档 CRUD、上传、导出
  api_test.go        # httptest 接口测试
frontend/
  src/main.ts              # 视图导航 + 版本徽章
  src/api.ts               # 后端 API 客户端
  src/samples.ts           # 演示用 Markdown
  src/sections/playground.ts  # 编辑器视图（配置面板 + 事件日志）
  src/sections/render.ts      # 渲染能力视图（客户端 vs 服务端对比）
  src/sections/tools.ts       # Lute 工具台
  src/sections/docs.ts        # 文档库
  src/sections/about.ts       # 技术栈与接口清单
  scripts/copy-vditor.mjs     # 复制 Vditor 静态资源
```

## 页面能演示什么

### 1. 编辑器（`src/sections/playground.ts`）
- 三种模式：`ir` 即时渲染 / `sv` 分屏预览 / `wysiwyg` 所见即所得，切换后重建实例
- 完整工具栏：emoji、headings、bold、italic、strike、link、list、ordered-list、check、outdent、indent、
  quote、line、code、inline-code、insert-before、insert-after、upload、table、record、undo、redo、
  fullscreen、edit-mode、both、preview、outline、export、devtools、info、help、update + 自定义按钮
- `outline` 大纲、`counter` 字数统计、`cache` localStorage 缓存、`toolbarConfig.pin` 固定工具栏、
  `typewriterMode` 打字机模式、`resize` 拖拽改高
- `preview`：`hljs`（行号 / 主题）、`math`（KaTeX / MathJax）、`markdown` 全套选项、`actions` 自定义动作、
  `parse` / `transform` 回调
- `upload` 对接后端 `/api/upload`（Vditor 约定响应格式），支持粘贴 / 拖拽
- `hint.extend` 自定义 `@` 提示、`customRenders` 自定义 `card` 代码块、`comment` 评论模式
- 主题（classic / dark）、图标（ant / material）、语言（zh_CN / en_US）
- 事件日志：`input` / `focus` / `blur` / `esc` / `ctrlEnter` / `select` / `unSelect` / `keydown` /
  `counter.after` / `cache.after` / `preview.parse` / `link.click` / `image.preview` / `upload.success` /
  `comment.*` / `customWysiwygToolbar` / `after`
- 控制台可直接操作实例：`window.vditor.getValue()`、`window.vditor.insertValue("...")`

### 2. 渲染能力（`src/sections/render.ts`）
`Vditor.preview` + `Vditor.md2html` 一次性铺开全部渲染引擎：ECharts、Mermaid 流程图 / 时序图、
mindmap、markmap、Graphviz、flowchart.js、abcjs 五线谱、wavedrom、KaTeX / MathJax、代码高亮、`[TOC]`；
右侧同时给出 **Go 版 Lute** 的渲染结果与原始 HTML，用于对照「语义化 HTML」与「浏览器执行脚本后的效果」。
可切换数学引擎、代码主题、内容主题（light / dark / wechat / ant-design）。

### 3. Lute 工具台（`src/sections/tools.ts`）
逐个按钮调用后端：`md2html`、`html2md`、`format`、`vditor-dom`（ir / sv / wysiwyg）、`spin`、`AST JSON`、
`echarts JSON`、`outline + 字数`、导出 HTML / Markdown。

### 4. 文档库（`src/sections/docs.ts`）
保存 / 列表 / 读取 / 载入编辑器 / 导出 / 删除，数据落盘在 `backend/data/docs.json`。

## 后端接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/health` | 服务状态、Lute 版本、Go 版本、文档数 |
| POST | `/api/lute/md2html` | Markdown → HTML（Lute 渲染） |
| POST | `/api/lute/html2md` | HTML → Markdown |
| POST | `/api/lute/format` | Markdown 格式化 |
| POST | `/api/lute/vditor-dom` | Markdown → Vditor 三模式 DOM |
| POST | `/api/lute/spin` | 自旋：输入态 DOM → 渲染态 DOM |
| POST | `/api/lute/outline` | 目录树 + 字数统计 |
| POST | `/api/lute/json` | Markdown → AST JSON |
| POST | `/api/lute/echarts` | ECharts 配置 JSON 归一 |
| GET | `/api/lute/emojis` | 内置表情对照表 |
| GET / POST | `/api/docs` | 文档列表 / 新建 |
| GET / PUT / DELETE | `/api/docs/{id}` | 读取 / 更新 / 删除 |
| POST | `/api/upload` | 图片上传（Vditor 约定格式） |
| POST | `/api/export` | 服务端导出 HTML / Markdown |

请求体统一为 `{ markdown, html, mode, options }`；`options` 与 Vditor 的 `options.preview.markdown` 同名，
**只传想覆盖的字段**，未传字段沿用默认值（与 Vditor 默认值保持一致），这样才能保证前后端渲染结果可比。

```bash
curl -X POST http://127.0.0.1:8080/api/lute/md2html \
  -H "Content-Type: application/json" \
  -d '{"markdown":"# 标题\n\n~~删除线~~ 与 $a^2$","options":{"autoSpace":true}}'
```

## 两个踩坑记录

1. **Vditor 的 options 合并会用显式 `undefined` 覆盖默认值**
   例如 `comment: cfg.enabled ? {...} : undefined` 会导致 `options.comment` 变成 `undefined`，
   而 WYSIWYG 构造里直接读 `options.comment.enable`，于是初始化抛错、编辑器空白。
   正确做法是「启用时才把可选配置挂到对象上」（见 `playground.ts` 的 `buildOptions`）。
2. **Go 端 options 只做部分覆盖**
   请求里的 `options` 用 `json.RawMessage` 接收，先填默认值再 `Unmarshal` 覆盖，
   否则客户端漏传的字段会变成 Go 零值（例如 `gfmStrikethrough=false`，删除线就不渲染了）。

## 已验证

- `go vet ./...` 通过，`go test ./...` 9 组接口测试全部通过
- `tsc --noEmit` + `vite build` 通过
- 浏览器实测（Chrome DevTools）：编辑器三种模式、暗色主题、英文界面、完整工具栏、大纲、字数、缓存、
  自定义工具栏按钮（回调后端 `/api/lute/outline`）、自定义 `card` 渲染块、评论模式开关、插入 / 取值、
  服务端渲染对比、上传接口、文档库保存 / 载入 / 导出 / 删除、渲染页全部图表引擎、工具台 9 个接口调用
- 生产模式（Go 托管 `dist`，:8080）与开发模式（Vite :5173 + 代理）均验证可用
