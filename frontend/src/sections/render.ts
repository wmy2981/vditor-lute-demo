import Vditor from "vditor";
import { api, type MarkdownOptions } from "../api";
import { RENDER_MD } from "../samples";
import { btn, codeBlock, el, field, select } from "../ui";
import type { View } from "../view";

const MD_OPTS: MarkdownOptions = {
  autoSpace: false,
  callout: true,
  inlineMath: true,
  footnotes: true,
  mark: true,
  sup: true,
  sub: true,
  toc: true,
  sanitize: true,
};

export function createRenderView(): View {
  return {
    id: "render",
    title: "渲染能力",
    desc: "Vditor 客户端渲染 vs Lute 服务端渲染，覆盖全部图表 / 公式引擎",
    async mount(host) {
      let engine: "KaTeX" | "MathJax" = "KaTeX";
      let codeTheme = "github";
      let contentTheme = "light";

      const source = el("textarea", { class: "textarea source", rows: "28", spellcheck: "false" });
      source.value = RENDER_MD;

      const surface = el("div", { class: "vditor-reset preview-surface" });
      const htmlOut = codeBlock("", "Vditor.md2html() —— 客户端 Lute 输出（截断展示）");
      const serverOut = codeBlock("", "POST /api/lute/md2html —— Go 版 Lute 输出");
      const frame = el("iframe", { class: "server-frame", title: "服务端渲染结果" });
      const meta = el("div", { class: "meta" });

      async function clientPreview() {
        surface.innerHTML = "";
        const options: IPreviewOptions = {
          cdn: "/vditor",
          mode: "light",
          lang: "zh_CN",
          anchor: 1,
          theme: { current: contentTheme },
          hljs: { enable: true, style: codeTheme, lineNumber: false },
          math: { engine, inlineDigit: false },
          markdown: MD_OPTS,
        };
        try {
          await Vditor.preview(surface, source.value, options);
          const html = await Vditor.md2html(source.value, options);
          htmlOut.pre.textContent = html.length > 2400 ? html.slice(0, 2400) + "\n…（已截断）" : html;
          meta.textContent = `客户端渲染完成 · ${surface.querySelectorAll("*").length} 个节点 · 引擎 ${engine} · 代码主题 ${codeTheme}`;
        } catch (err) {
          meta.textContent = `客户端渲染失败: ${(err as Error).message}`;
        }
      }

      async function serverRender() {
        try {
          const { html, cost } = await api.md2html(source.value, { ...MD_OPTS });
          serverOut.pre.textContent = html.slice(0, 2400) + (html.length > 2400 ? "\n…（已截断）" : "");
          frame.srcdoc = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<style>body{font:15px/1.75 -apple-system,"Segoe UI","Noto Sans SC",sans-serif;color:#1f2328;margin:0;padding:16px}
pre{background:#f6f8fa;padding:10px;border-radius:6px;overflow:auto}table{border-collapse:collapse;margin:12px 0}
td,th{border:1px solid #d0d7de;padding:4px 10px}blockquote{border-left:3px solid #d0d7de;margin:0;padding-left:12px;color:#57606a}
.vditor-anchor{display:none}</style></head><body>${html}</body></html>`;
          meta.textContent = `服务端（Lute ${cost}）渲染完成，${html.length} 字符`;
        } catch (err) {
          meta.textContent = `服务端渲染失败: ${(err as Error).message}`;
        }
      }

      const controls = el(
        "div",
        { class: "actions" },
        field(
          "数学引擎",
          select(
            [
              { value: "KaTeX", label: "KaTeX（快）" },
              { value: "MathJax", label: "MathJax（兼容性强）" },
            ],
            engine,
            (v) => (engine = v),
          ),
        ),
        field(
          "代码主题",
          select(
            ["github", "monokai", "native", "vs2015", "dracula", "xcode"].map((v) => ({ value: v, label: v })),
            codeTheme,
            (v) => (codeTheme = v),
          ),
        ),
        field(
          "内容主题",
          select(
            ["light", "dark", "wechat", "ant-design"].map((v) => ({ value: v, label: v })),
            contentTheme,
            (v) => {
              contentTheme = v;
              Vditor.setContentTheme(v, "/vditor/dist/css/content-theme");
            },
          ),
        ),
        btn("客户端渲染", clientPreview, "btn primary"),
        btn("服务端渲染", serverRender),
        btn("两者都跑", async () => {
          await Promise.all([clientPreview(), serverRender()]);
        }),
      );

      host.append(
        el(
          "div",
          { class: "guide" },
          "客户端由 Vditor 加载本地 ",
          el("code", {}, "/vditor/dist/js"),
          " 下的 KaTeX / MathJax / Mermaid / ECharts / Graphviz / mindmap / abcjs / markmap / flowchart / wavedrom 完成渲染；",
          "服务端 Lute（Go）只负责把 Markdown 转成语义化 HTML，图表与公式仍需浏览器执行脚本——这正是 Vditor + Lute 的分工。",
        ),
        controls,
        meta,
        el(
          "div",
          { class: "split" },
          el("div", { class: "col" }, el("div", { class: "col-title" }, "Markdown 源"), source),
          el("div", { class: "col" }, el("div", { class: "col-title" }, "Vditor 客户端渲染"), surface),
        ),
        el(
          "div",
          { class: "split" },
          el("div", { class: "col" }, el("div", { class: "col-title" }, "服务端 Lute 渲染结果"), frame),
          el("div", { class: "col" }, serverOut.node, htmlOut.node),
        ),
      );

      await clientPreview();
      await serverRender();
    },
  };
}
