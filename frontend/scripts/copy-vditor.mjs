import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// 把 node_modules/vditor/dist 复制到 public/vditor/dist，
// 这样 Vditor 的懒加载资源（KaTeX/MathJax/Mermaid/ECharts/icons/i18n…）全部走本地，
// 配合 options.cdn = "/vditor" 使用，无需外网 CDN。
const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "vditor", "dist");
const publicDir = join(root, "public", "vditor");
const dest = join(publicDir, "dist");
const marker = join(publicDir, ".version");
const version = JSON.parse(readFileSync(join(root, "node_modules", "vditor", "package.json"), "utf8")).version;

if (existsSync(dest) && existsSync(marker) && readFileSync(marker, "utf8").trim() === version) {
  console.log(`[vditor] 本地静态资源已就绪 (v${version})`);
} else {
  rmSync(publicDir, { recursive: true, force: true });
  mkdirSync(dirname(dest), { recursive: true });
  cpSync(src, dest, { recursive: true });
  writeFileSync(marker, version);
  console.log(`[vditor] 已复制静态资源 v${version} -> public/vditor/dist`);
}
