import vditorPkg from "vditor/package.json";
import { api } from "./api";
import { createAboutView } from "./sections/about";
import { createDocsView } from "./sections/docs";
import { createPlayground } from "./sections/playground";
import { createRenderView } from "./sections/render";
import { createToolsView } from "./sections/tools";
import { el } from "./ui";
import type { View } from "./view";
import "./style.css";

const views: View[] = [createPlayground(), createRenderView(), createToolsView(), createDocsView(), createAboutView()];

const nav = document.getElementById("sidenav")!;
const container = document.getElementById("views")!;
const badges = document.getElementById("badges")!;

interface Mounted {
  node: HTMLElement;
  body: HTMLElement;
  ready: boolean;
}
const mounted = new Map<string, Mounted>();

function badge(text: string, kind = ""): HTMLElement {
  return el("span", { class: `badge ${kind}` }, text);
}

async function renderBadges() {
  badges.innerHTML = "";
  badges.append(badge(`Vditor v${vditorPkg.version}`));
  try {
    const health = await api.health();
    badges.append(badge(`Lute ${health.lute}`, "ok"));
    badges.append(badge(health.go));
    badges.append(badge(`后端在线 · ${health.docs} 篇文档`, "ok"));
  } catch {
    badges.append(badge("后端未连接（先 go run .）", "danger"));
  }
}

function createHost(view: View): Mounted {
  const body = el("div", { class: "view-body" });
  const node = el(
    "section",
    { class: "view" },
    el("h1", { class: "view-title" }, view.title),
    el("p", { class: "view-desc" }, view.desc),
  );
  node.append(body);
  const entry: Mounted = { node, body, ready: false };
  entry.ready = true;
  void Promise.resolve(view.mount(body)).catch((err) => {
    body.append(el("div", { class: "error" }, `视图渲染失败: ${(err as Error).message}`));
    console.error(err);
  });
  return entry;
}

function show(id: string) {
  for (const b of nav.querySelectorAll("button")) b.classList.toggle("active", b.dataset.id === id);
  const view = views.find((v) => v.id === id);
  if (!view) return;
  let entry = mounted.get(id);
  if (!entry) {
    entry = createHost(view);
    mounted.set(id, entry);
  }
  container.innerHTML = "";
  container.append(entry.node);
  window.scrollTo({ top: 0 });
}

for (const view of views) {
  const b = el("button", { class: "nav-item", type: "button" }, view.title, el("small", {}, view.desc));
  b.dataset.id = view.id;
  b.addEventListener("click", () => show(view.id));
  nav.append(b);
}

void renderBadges();
setInterval(() => void renderBadges(), 30_000);
show("editor");
