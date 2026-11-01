import { api } from "../api";
import { TOOLS_MD } from "../samples";
import { btn, codeBlock, el } from "../ui";
import type { View } from "../view";

const HTML_SAMPLE = `<h2>你好 Lute</h2>
<p><strong>加粗</strong>、<em>斜体</em>、<a href="https://b3log.org/vditor">链接</a></p>
<ul><li>第一项</li><li>第二项</li></ul>
<table><thead><tr><th>列 A</th><th>列 B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>`;

export function createToolsView(): View {
  return {
    id: "tools",
    title: "Lute 工具台",
    desc: "逐个调用 Go 后端暴露的 Lute 能力",
    mount(host) {
      const md = el("textarea", { class: "textarea", rows: "16", spellcheck: "false" });
      md.value = TOOLS_MD;
      const htmlInput = el("textarea", { class: "textarea", rows: "6", spellcheck: "false" });
      htmlInput.value = HTML_SAMPLE;

      const out = codeBlock("", "响应");
      const meta = el("div", { class: "meta" }, "等待调用…");
      const outlineBox = el("div", { class: "outline-box" });

      const show = (text: string, label: string) => {
        out.pre.textContent = text;
        meta.textContent = label;
      };

      const run = async (label: string, fn: () => Promise<string>) => {
        meta.textContent = `${label} 调用中…`;
        try {
          show(await fn(), label);
        } catch (err) {
          show(`错误: ${(err as Error).message}`, `${label} 失败`);
        }
      };

      const actions = el(
        "div",
        { class: "actions" },
        btn(
          "md2html",
          () => run("md2html", async () => (await api.md2html(md.value)).html),
          "btn primary",
        ),
        btn("html2md", () => run("html2md", async () => (await api.html2md(htmlInput.value)).markdown)),
        btn("format", () => run("format", async () => (await api.format(md.value)).markdown)),
        btn("vditor-dom · ir", () => run("vditor-dom ir", async () => (await api.vditorDom(md.value, "ir")).html)),
        btn("vditor-dom · sv", () => run("vditor-dom sv", async () => (await api.vditorDom(md.value, "sv")).html)),
        btn("vditor-dom · wysiwyg", () =>
          run("vditor-dom wysiwyg", async () => (await api.vditorDom(md.value, "wysiwyg")).html),
        ),
        btn("spin · sv", () => run("spin sv", async () => (await api.spin({ markdown: md.value, mode: "sv" })).html)),
        btn("AST JSON", () => run("AST JSON", async () => (await api.astJSON(md.value)).json)),
        btn("echarts JSON", () => run("echarts JSON", async () => (await api.echartsJSON(md.value)).json)),
        btn("outline + 字数", async () => {
          await run("outline", async () => {
            const { outline, count } = await api.outline(md.value);
            outlineBox.innerHTML = "";
            for (const n of outline) {
              outlineBox.append(
                el(
                  "div",
                  { class: "outline-row", style: `padding-left:${(n.level - 1) * 18}px` },
                  el("span", { class: "outline-level" }, `H${n.level}`),
                  el("span", { class: "outline-text" }, n.text),
                  el("code", { class: "outline-id" }, `#${n.id}`),
                ),
              );
            }
            return `共 ${outline.length} 个标题 · 字符 ${count.chars} · 汉字 ${count.cjk} · 英文词 ${count.words}`;
          });
        }),
        btn("导出 HTML", () => api.download("lute-toolbench", md.value, "html")),
        btn("导出 MD", () => api.download("lute-toolbench", md.value, "md")),
      );

      host.append(
        el(
          "div",
          { class: "guide" },
          "全部接口都是 ",
          el("code", {}, "POST /api/lute/*"),
          "，请求体统一为 ",
          el("code", {}, "{ markdown, html, mode, options }"),
          "；options 字段与 Vditor 的 ",
          el("code", {}, "options.preview.markdown"),
          " 同名，可用来验证前后端渲染是否一致。",
        ),
        el(
          "div",
          { class: "split" },
          el("div", { class: "col" }, el("div", { class: "col-title" }, "markdown 入参"), md),
          el("div", { class: "col" }, el("div", { class: "col-title" }, "html 入参（html2md / spin 使用）"), htmlInput),
        ),
        actions,
        meta,
        out.node,
        outlineBox,
      );
    },
  };
}
