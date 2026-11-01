import vditorPkg from "vditor/package.json";
import { api, type Health } from "../api";
import { el } from "../ui";
import type { View } from "../view";

const ENDPOINTS: [string, string, string][] = [
  ["GET", "/api/health", "服务状态、Lute 版本、Go 版本、文档数量"],
  ["POST", "/api/lute/md2html", "Markdown → HTML（服务端 Lute 渲染）"],
  ["POST", "/api/lute/html2md", "HTML → Markdown"],
  ["POST", "/api/lute/format", "Markdown 格式化（标记符归一、空行处理）"],
  ["POST", "/api/lute/vditor-dom", "Markdown → Vditor 三模式 DOM（ir / sv / wysiwyg）"],
  ["POST", "/api/lute/spin", "Lute 自旋：输入态 DOM → 渲染态 DOM"],
  ["POST", "/api/lute/outline", "提取目录树 + 字数统计"],
  ["POST", "/api/lute/json", "Markdown → AST JSON"],
  ["POST", "/api/lute/echarts", "ECharts 配置 JSON 归一"],
  ["GET", "/api/lute/emojis", "内置表情对照表"],
  ["GET/POST", "/api/docs", "文档列表 / 新建文档"],
  ["GET/PUT/DELETE", "/api/docs/{id}", "读取 / 更新 / 删除文档"],
  ["POST", "/api/upload", "图片上传（返回 Vditor 约定格式）"],
  ["POST", "/api/export", "服务端导出 HTML / Markdown"],
];

export function createAboutView(): View {
  return {
    id: "about",
    title: "关于",
    desc: "技术栈、接口清单与运行方式",
    async mount(host) {
      let health: Health | null = null;
      try {
        health = await api.health();
      } catch {
        /* 后端未启动时仍展示静态信息 */
      }

      host.append(
        el(
          "div",
          { class: "panel" },
          el("div", { class: "panel-title" }, "技术栈版本"),
          el(
            "table",
            { class: "tbl" },
            el(
              "tbody",
              {},
              el("tr", {}, el("th", {}, "前端"), el("td", {}, `Vditor ${vditorPkg.version} + TypeScript + Vite`)),
              el("tr", {}, el("th", {}, "后端"), el("td", {}, `Go ${health?.go ?? "?"} + Lute ${health?.lute ?? "?"}`)),
              el("tr", {}, el("th", {}, "静态资源"), el("td", {}, "copy-vditor.mjs 把 vditor/dist 复制到 public/vditor/dist，options.cdn = /vditor")),
            ),
          ),
        ),
        el(
          "div",
          { class: "panel" },
          el("div", { class: "panel-title" }, "接口清单"),
          el(
            "table",
            { class: "tbl" },
            el(
              "thead",
              {},
              el("tr", {}, el("th", {}, "方法"), el("th", {}, "路径"), el("th", {}, "说明")),
            ),
            el(
              "tbody",
              {},
              ...ENDPOINTS.map(([m, p, d]) =>
                el("tr", {}, el("td", {}, el("code", {}, m)), el("td", {}, el("code", {}, p)), el("td", {}, d)),
              ),
            ),
          ),
        ),
        el(
          "div",
          { class: "panel" },
          el("div", { class: "panel-title" }, "本地运行"),
          el(
            "pre",
            { class: "out" },
            `# 1. 后端（默认 8080）
cd backend && go run .

# 2. 前端（默认 5173，/api 已代理到后端）
cd frontend && pnpm install && pnpm dev

# 3. 生产构建：前端产物由后端一并托管
cd frontend && pnpm build && cd ../backend && go run .

# 4. 测试
cd backend && go test ./...`,
          ),
        ),
      );
    },
  };
}
