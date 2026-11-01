import { api, type Doc } from "../api";
import { bus } from "../bus";
import { MAIN_MD } from "../samples";
import { btn, el } from "../ui";
import type { View } from "../view";

export function createDocsView(): View {
  return {
    id: "docs",
    title: "文档库",
    desc: "Go 后端持久化：保存 / 读取 / 导出 / 删除",
    mount(host) {
      const nameInput = el("input", { class: "input", type: "text", value: "我的第一篇笔记" });
      const mdInput = el("textarea", { class: "textarea", rows: "10", spellcheck: "false" });
      mdInput.value = MAIN_MD;
      const list = el("div", { class: "doc-list" });
      const meta = el("div", { class: "meta" }, "加载中…");

      async function refresh() {
        try {
          const { docs } = await api.docs.list();
          list.innerHTML = "";
          meta.textContent = `服务端共 ${docs.length} 篇文档（data/docs.json）`;
          if (docs.length === 0) {
            list.append(el("div", { class: "empty" }, "还没有文档，点「保存为新文档」试试。"));
          }
          for (const d of docs) {
            list.append(row(d));
          }
        } catch (err) {
          meta.textContent = `读取失败: ${(err as Error).message}`;
        }
      }

      function row(d: Doc): HTMLElement {
        const updated = new Date(d.updated).toLocaleString("zh-CN", { hour12: false });
        return el(
          "div",
          { class: "doc-row" },
          el(
            "div",
            { class: "doc-main" },
            el("div", { class: "doc-name" }, d.name),
            el("div", { class: "doc-meta" }, `#${d.id} · ${updated} · ${d.markdown.length} 字符`),
          ),
          el(
            "div",
            { class: "doc-actions" },
            btn("载入编辑器", () => {
              bus.setEditorValue(d.markdown);
              meta.textContent = `已把「${d.name}」推送到编辑器视图`;
            }, "btn small"),
            btn("填入表单", () => {
              nameInput.value = d.name;
              mdInput.value = d.markdown;
              meta.textContent = `已载入「${d.name}」`;
            }, "btn small"),
            btn("导出 HTML", () => api.download(d.name, d.markdown, "html"), "btn small"),
            btn("导出 MD", () => api.download(d.name, d.markdown, "md"), "btn small"),
            btn("删除", async () => {
              await api.docs.remove(d.id);
              await refresh();
            }, "btn small danger"),
          ),
        );
      }

      const actions = el(
        "div",
        { class: "actions" },
        btn("保存为新文档", async () => {
          const { id } = await api.docs.create(nameInput.value || "未命名文档", mdInput.value);
          meta.textContent = `已保存，id=${id}`;
          await refresh();
        }, "btn primary"),
        btn("刷新列表", refresh),
        btn("填入示例", () => {
          mdInput.value = MAIN_MD;
          meta.textContent = "已填入示例 Markdown";
        }),
      );

      host.append(
        el(
          "div",
          { class: "guide" },
          "文档通过 ",
          el("code", {}, "GET/POST/PUT/DELETE /api/docs"),
          " 管理，落盘在 ",
          el("code", {}, "backend/data/docs.json"),
          "；导出走 ",
          el("code", {}, "POST /api/export"),
          "，由服务端 Lute 生成最终文件。",
        ),
        el(
          "div",
          { class: "grid" },
          el("label", { class: "field" }, el("span", { class: "field-label" }, "文档名称"), nameInput),
        ),
        mdInput,
        actions,
        meta,
        list,
      );

      void refresh();
    },
  };
}
