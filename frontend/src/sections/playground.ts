import Vditor from "vditor";
import "vditor/dist/index.css";
import { api, type MarkdownOptions } from "../api";
import { bus } from "../bus";
import { MAIN_MD } from "../samples";
import { Logger, btn, checkbox, codeBlock, el, field, select } from "../ui";
import type { View } from "../view";

type Mode = "ir" | "sv" | "wysiwyg";

interface Config {
  mode: Mode;
  theme: "classic" | "dark";
  icon: "ant" | "material";
  lang: "zh_CN" | "en_US";
  mathEngine: "KaTeX" | "MathJax";
  previewMode: "both" | "editor";
  hljsLineNumber: boolean;
  counter: boolean;
  outline: boolean;
  cache: boolean;
  typewriter: boolean;
  pin: boolean;
  hintExtend: boolean;
  customRender: boolean;
  customButton: boolean;
  comment: boolean;
  md: MarkdownOptions;
}

const FULL_TOOLBAR: (string | IMenuItem)[] = [
  "emoji",
  "headings",
  "bold",
  "italic",
  "strike",
  "link",
  "|",
  "list",
  "ordered-list",
  "check",
  "outdent",
  "indent",
  "|",
  "quote",
  "line",
  "code",
  "inline-code",
  "insert-before",
  "insert-after",
  "|",
  "upload",
  "table",
  "record",
  "|",
  "undo",
  "redo",
  "|",
  "fullscreen",
  "edit-mode",
  "both",
  "preview",
  "outline",
  "export",
  "devtools",
  "info",
  "help",
  "update",
];

const MD_TOGGLES: { key: keyof MarkdownOptions; label: string }[] = [
  { key: "autoSpace", label: "autoSpace 中英文自动空格" },
  { key: "fixTermTypo", label: "fixTermTypo 术语矫正" },
  { key: "toc", label: "toc 目录" },
  { key: "mark", label: "mark ==高亮==" },
  { key: "sup", label: "sup ^上标^" },
  { key: "sub", label: "sub ~下标~" },
  { key: "footnotes", label: "footnotes 脚注" },
  { key: "callout", label: "callout 提示块" },
  { key: "inlineMath", label: "inlineMath 行内公式" },
  { key: "sanitize", label: "sanitize XSS 过滤" },
  { key: "listStyle", label: "listStyle 列表样式" },
  { key: "codeBlockPreview", label: "codeBlockPreview 代码预览" },
  { key: "mathBlockPreview", label: "mathBlockPreview 公式预览" },
  { key: "paragraphBeginningSpace", label: "paragraphBeginningSpace 段首缩进" },
];

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function createPlayground(): View {
  return {
    id: "editor",
    title: "编辑器",
    desc: "三种模式 + 完整工具栏 + 大纲 / 计数 / 缓存 / 上传 / 评论",
    mount(host) {
      let vditor: Vditor | null = null;
      let value = MAIN_MD;

      const cfg: Config = {
        mode: "ir",
        theme: "classic",
        icon: "ant",
        lang: "zh_CN",
        mathEngine: "KaTeX",
        previewMode: "both",
        hljsLineNumber: true,
        counter: true,
        outline: true,
        cache: true,
        typewriter: false,
        pin: false,
        hintExtend: true,
        customRender: false,
        customButton: true,
        comment: false,
        md: {
          autoSpace: false,
          callout: true,
          inlineMath: true,
          paragraphBeginningSpace: false,
          fixTermTypo: false,
          toc: false,
          footnotes: true,
          sanitize: true,
          mark: true,
          gfmAutoLink: true,
          sup: true,
          sub: true,
          listStyle: false,
          codeBlockPreview: true,
          mathBlockPreview: true,
        },
      };

      const editorHost = el("div", { class: "editor-host" });
      const valueOut = codeBlock("", "vditor.getValue() —— 当前 Markdown");
      const htmlOut = codeBlock("", "vditor.getHTML() —— 当前 HTML");
      const serverOut = codeBlock("", "Go 后端 POST /api/lute/md2html —— 服务端渲染结果");
      const logOut = codeBlock("", "事件回调日志（Vditor options 回调）");
      const logger = new Logger(logOut.pre);

      const mdToggles = new Map<keyof MarkdownOptions, boolean>();
      for (const t of MD_TOGGLES) mdToggles.set(t.key, Boolean(cfg.md[t.key]));

      function buildOptions(): IOptions {
        for (const [k, v] of mdToggles) (cfg.md as Record<string, unknown>)[k as string] = v;

        const base: IOptions = {
          cdn: "/vditor",
          value,
          height: 620,
          minHeight: 420,
          mode: cfg.mode,
          theme: cfg.theme,
          icon: cfg.icon,
          lang: cfg.lang,
          placeholder: "在这里输入 Markdown，支持拖拽 / 粘贴图片…",
          tab: "  ",
          typewriterMode: cfg.typewriter,
          toolbar: FULL_TOOLBAR,
          toolbarConfig: { pin: cfg.pin },
          counter: {
            enable: cfg.counter,
            type: "markdown",
            after: (length) => logger.log("counter.after", `计数 ${length}`),
          },
          cache: {
            id: "vditor-lute-demo",
            enable: cfg.cache,
            after: (md) => logger.log("cache.after", `已缓存 ${md.length} 字符`),
          },
          outline: { enable: cfg.outline, position: "left" },
          resize: { enable: true, after: (h) => logger.log("resize.after", `高度 ${Math.round(h)}px`) },
          preview: {
            delay: 300,
            maxWidth: 900,
            mode: cfg.previewMode,
            hljs: { enable: true, lineNumber: cfg.hljsLineNumber, style: "github" },
            math: { engine: cfg.mathEngine, inlineDigit: false, macros: {} },
            markdown: { ...cfg.md },
            actions: [
              {
                key: "server-export",
                text: "服务端导出 HTML",
                tooltip: "调用 Go 后端 Lute 生成 HTML 并下载",
                click: () => {
                  void api
                    .download("vditor-demo", vditor?.getValue() ?? "", "html")
                    .then(() => logger.log("preview.actions", "已调用后端导出 HTML"));
                },
              },
            ],
            parse: (element) => logger.log("preview.parse", `预览渲染完成，${element.querySelectorAll("*").length} 个节点`),
          },
          upload: {
            url: "/api/upload",
            fieldName: "file[]",
            max: 10 * 1024 * 1024,
            accept: "image/*",
            multiple: true,
            success: (_editor, msg) => logger.log("upload.success", msg),
            error: (msg) => logger.log("upload.error", msg),
          },
          link: {
            isOpen: false,
            click: (bom) => logger.log("link.click", bom.getAttribute("href") ?? ""),
          },
          image: {
            isPreview: true,
            preview: (bom) => logger.log("image.preview", (bom as HTMLImageElement).getAttribute("src") ?? ""),
          },
          classes: { preview: "vditor-demo-preview" },
          customWysiwygToolbar: (type) => logger.log("customWysiwygToolbar", type),
          input: (v) => logger.log("input", `${v.length} 字符`),
          focus: () => logger.log("focus", "获得焦点"),
          blur: () => logger.log("blur", "失去焦点"),
          esc: () => logger.log("esc", "按下 Esc"),
          ctrlEnter: () => logger.log("ctrlEnter", "按下 Ctrl/Cmd + Enter"),
          select: (v) => logger.log("select", `选中「${v.slice(0, 20)}」`),
          unSelect: () => logger.log("unSelect", "取消选中"),
          keydown: (e) => {
            if (e.ctrlKey || e.metaKey) logger.log("keydown", `${e.ctrlKey ? "Ctrl" : "Cmd"} + ${e.key}`);
          },
          after: () => logger.log("after", `编辑器渲染完成 (Vditor v${vditor?.version ?? "?"})`),
        };

        // 注意：Vditor 的 options 合并会用显式 undefined 覆盖默认值，
        // 所以可选配置只能在启用时挂到对象上。
        if (cfg.hintExtend) {
          base.hint = {
            delay: 100,
            emojiPath: "/vditor/dist/images/emoji",
            extend: [
              {
                key: "@",
                hint: (key: string) => [
                  { html: `<b>@${key}Lute</b> <small>Go 后端</small>`, value: `@Lute ` },
                  { html: `<b>@${key}Vditor</b> <small>前端编辑器</small>`, value: `@Vditor ` },
                  { html: `<b>@${key}SiYuan</b> <small>笔记应用</small>`, value: `@SiYuan ` },
                ],
              },
            ],
          };
        }
        if (cfg.customRender) {
          base.customRenders = [
            {
              language: "card",
              render: (element) => {
                const [title, ...rest] = (element.textContent ?? "").split("\n");
                element.innerHTML =
                  `<div class="demo-card"><div class="demo-card-title">${escapeHtml(title ?? "")}</div>` +
                  `<div class="demo-card-body">${escapeHtml(rest.join("\n").trim())}</div></div>`;
                logger.log("customRenders", `渲染自定义代码块 card：${title ?? ""}`);
              },
            },
          ];
        }
        if (cfg.comment) {
          base.comment = {
            enable: true,
            add: (id, text) => logger.log("comment.add", `${id}: ${text}`),
            remove: (ids) => logger.log("comment.remove", ids.join(",")),
            scroll: (top) => logger.log("comment.scroll", `${Math.round(top)}`),
            adjustTop: (data) => logger.log("comment.adjustTop", `${data.length} 条评论`),
          };
        }
        return base;
      }

      function rebuild() {
        if (vditor) {
          try {
            value = vditor.getValue();
          } catch {
            /* 上一次初始化未完成时 getValue 会抛错，忽略即可 */
          }
          vditor.clearCache();
          vditor.destroy();
          vditor = null;
        }
        editorHost.innerHTML = "";
        const mount = el("div", { class: "vditor-mount" });
        editorHost.append(mount);
        const options = buildOptions();
        if (cfg.customButton) {
          options.toolbar = [
            ...FULL_TOOLBAR,
            "|",
            {
              name: "demo-btn",
              tip: "自定义工具栏按钮（后端校验文档）",
              className: "demo-toolbar-btn",
              icon: '<svg viewBox="0 0 16 16" width="16" height="16"><path fill="currentColor" d="M8 1l2.2 4.7 5 .7-3.6 3.5.9 5-4.5-2.4L3.5 15l.9-5L.8 6.4l5-.7L8 1z"/></svg>',
              click: async () => {
                const md = vditor?.getValue() ?? "";
                logger.log("toolbar.click", "自定义按钮被点击");
                vditor?.tip(`已发送 ${md.length} 字符到后端校验`);
                try {
                  const { outline } = await api.outline(md);
                  logger.log("toolbar.click", `后端解析出 ${outline.length} 个标题`);
                } catch (err) {
                  logger.log("toolbar.click", `后端调用失败: ${(err as Error).message}`);
                }
              },
            },
          ];
        }
        vditor = new Vditor(mount, options);
        // 方便在浏览器控制台调试：window.vditor.getValue() 等
        (window as unknown as { vditor: Vditor }).vditor = vditor;
      }

      bus.onSetEditorValue((md) => {
        value = md;
        if (vditor) vditor.setValue(md, true);
        else rebuild();
        logger.log("bus.setValue", `文档库载入 ${md.length} 字符`);
      });

      // —— 配置面板 ——
      const configPanel = el(
        "div",
        { class: "panel" },
        el("div", { class: "panel-title" }, "Vditor 配置（改完点「应用并重建」）"),
        el(
          "div",
          { class: "grid" },
          field(
            "mode",
            select<Mode>(
              [
                { value: "ir", label: "ir 即时渲染" },
                { value: "sv", label: "sv 分屏预览" },
                { value: "wysiwyg", label: "wysiwyg 所见即所得" },
              ],
              cfg.mode,
              (v) => (cfg.mode = v),
            ),
          ),
          field(
            "theme",
            select(
              [
                { value: "classic", label: "classic 亮色" },
                { value: "dark", label: "dark 暗色" },
              ],
              cfg.theme,
              (v) => (cfg.theme = v),
            ),
          ),
          field(
            "icon",
            select(
              [
                { value: "ant", label: "ant" },
                { value: "material", label: "material" },
              ],
              cfg.icon,
              (v) => (cfg.icon = v),
            ),
          ),
          field(
            "lang",
            select(
              [
                { value: "zh_CN", label: "zh_CN" },
                { value: "en_US", label: "en_US" },
              ],
              cfg.lang,
              (v) => (cfg.lang = v),
            ),
          ),
          field(
            "数学引擎",
            select(
              [
                { value: "KaTeX", label: "KaTeX" },
                { value: "MathJax", label: "MathJax" },
              ],
              cfg.mathEngine,
              (v) => (cfg.mathEngine = v),
            ),
          ),
          field(
            "preview.mode",
            select(
              [
                { value: "both", label: "both" },
                { value: "editor", label: "editor" },
              ],
              cfg.previewMode,
              (v) => (cfg.previewMode = v),
            ),
          ),
        ),
        el(
          "div",
          { class: "checks" },
          checkbox("counter 字数统计", cfg.counter, (v) => (cfg.counter = v)),
          checkbox("outline 大纲", cfg.outline, (v) => (cfg.outline = v)),
          checkbox("cache 本地缓存", cfg.cache, (v) => (cfg.cache = v)),
          checkbox("hljs.lineNumber 代码行号", cfg.hljsLineNumber, (v) => (cfg.hljsLineNumber = v)),
          checkbox("typewriterMode 打字机", cfg.typewriter, (v) => (cfg.typewriter = v)),
          checkbox("toolbarConfig.pin 固定工具栏", cfg.pin, (v) => (cfg.pin = v)),
          checkbox("hint.extend 自定义 @ 提示", cfg.hintExtend, (v) => (cfg.hintExtend = v)),
          checkbox("customRenders 自定义 card 块", cfg.customRender, (v) => (cfg.customRender = v)),
          checkbox("自定义工具栏按钮", cfg.customButton, (v) => (cfg.customButton = v)),
          checkbox("comment 评论模式", cfg.comment, (v) => (cfg.comment = v)),
        ),
        el(
          "div",
          { class: "checks" },
          ...MD_TOGGLES.map((t) => checkbox(t.label, mdToggles.get(t.key) ?? false, (v) => mdToggles.set(t.key, v))),
        ),
      );

      // —— 操作按钮 ——
      const actions = el(
        "div",
        { class: "actions" },
        btn("应用并重建", () => rebuild(), "btn primary"),
        btn("取 Markdown", () => {
          valueOut.pre.textContent = vditor?.getValue() ?? "";
        }),
        btn("取 HTML", () => {
          htmlOut.pre.textContent = vditor?.getHTML() ?? "";
        }),
        btn("插入示例内容", () => vditor?.insertValue("\n\n> 由 insertValue() 插入的一段内容。\n")),
        btn("设置内容", () => vditor?.setValue(MAIN_MD)),
        btn("聚焦", () => vditor?.focus()),
        btn("禁用", () => vditor?.disabled()),
        btn("启用", () => vditor?.enable()),
        btn("清空缓存", () => {
          vditor?.clearCache();
          logger.log("cache", "已清空 localStorage 缓存");
        }),
        btn("服务端渲染对比", async () => {
          const md = vditor?.getValue() ?? "";
          const { html, cost } = await api.md2html(md, cfg.md);
          serverOut.pre.textContent = `${html}\n\n<!-- Lute(Go) 耗时 ${cost} -->`;
          logger.log("api.md2html", `服务端返回 ${html.length} 字符，耗时 ${cost}`);
        }),
        btn("导出 HTML（后端）", () => api.download("vditor-demo", vditor?.getValue() ?? "", "html")),
        btn("导出 MD（后端格式化）", () => api.download("vditor-demo", vditor?.getValue() ?? "", "md")),
        btn("销毁", () => {
          vditor?.destroy();
          vditor = null;
          editorHost.innerHTML = "";
          logger.log("destroy", "编辑器已销毁");
        }),
        btn("清空日志", () => logger.clear()),
      );

      host.append(
        el(
          "div",
          { class: "guide" },
          "快捷键：",
          el("code", {}, "Ctrl/Cmd + B"),
          " 加粗、",
          el("code", {}, "Ctrl/Cmd + I"),
          " 斜体、",
          el("code", {}, "Ctrl/Cmd + Enter"),
          " 触发 ctrlEnter、",
          el("code", {}, "Esc"),
          " 触发 esc；输入 ",
          el("code", {}, "@"),
          " 体验自定义 hint，代码块写成 ",
          el("code", {}, "```card"),
          " 可看到 customRenders（需在配置里勾选）。",
        ),
        configPanel,
        actions,
        editorHost,
        el("div", { class: "outputs" }, valueOut.node, htmlOut.node, serverOut.node, logOut.node),
      );

      rebuild();
    },
  };
}
