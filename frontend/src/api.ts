export type LuteMode = "ir" | "sv" | "wysiwyg";

/** 与后端 Lute 选项、Vditor options.preview.markdown 保持同名同义 */
export interface MarkdownOptions {
  autoSpace?: boolean;
  callout?: boolean;
  inlineMath?: boolean;
  paragraphBeginningSpace?: boolean;
  fixTermTypo?: boolean;
  toc?: boolean;
  footnotes?: boolean;
  sanitize?: boolean;
  linkBase?: string;
  linkPrefix?: string;
  listStyle?: boolean;
  mark?: boolean;
  gfmAutoLink?: boolean;
  sup?: boolean;
  sub?: boolean;
  codeBlockPreview?: boolean;
  mathBlockPreview?: boolean;

  codeHighlight?: boolean;
  codeLineNumber?: boolean;
  codeStyle?: string;

  headingId?: boolean;
  headingAnchor?: boolean;
  emoji?: boolean;
  emojiSite?: string;
  imageLazyLoad?: string;
  softBreak2HardBreak?: boolean;
  gfmTable?: boolean;
  gfmTaskListItem?: boolean;
  gfmStrikethrough?: boolean;
  yamlFrontMatter?: boolean;
  setext?: boolean;
  indentCodeBlock?: boolean;
  htmlTag2TextMark?: boolean;
}

export interface Health {
  status: string;
  lute: string;
  go: string;
  docs: number;
  serverTime: string;
}

export interface OutlineNode {
  level: number;
  id: string;
  text: string;
}

export interface Doc {
  id: string;
  name: string;
  markdown: string;
  updated: string;
}

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, init);
  if (!res.ok) {
    let msg = `${res.status} ${res.statusText}`;
    try {
      const j = (await res.json()) as { error?: string };
      if (j.error) msg = j.error;
    } catch {
      /* 忽略非 JSON 响应 */
    }
    throw new Error(msg);
  }
  return (await res.json()) as T;
}

const json = (body: unknown): RequestInit => ({
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const api = {
  health: () => req<Health>("/api/health"),
  md2html: (markdown: string, options?: MarkdownOptions) =>
    req<{ html: string; cost: string }>("/api/lute/md2html", json({ markdown, options })),
  html2md: (html: string) => req<{ markdown: string }>("/api/lute/html2md", json({ html })),
  format: (markdown: string) => req<{ markdown: string }>("/api/lute/format", json({ markdown })),
  vditorDom: (markdown: string, mode: LuteMode, options?: MarkdownOptions) =>
    req<{ html: string }>("/api/lute/vditor-dom", json({ markdown, mode, options })),
  spin: (payload: { markdown?: string; html?: string; mode: LuteMode }) =>
    req<{ html: string }>("/api/lute/spin", json(payload)),
  outline: (markdown: string) =>
    req<{ outline: OutlineNode[]; count: { chars: number; cjk: number; words: number } }>(
      "/api/lute/outline",
      json({ markdown }),
    ),
  astJSON: (markdown: string) => req<{ json: string }>("/api/lute/json", json({ markdown })),
  echartsJSON: (markdown: string) => req<{ json: string }>("/api/lute/echarts", json({ markdown })),
  docs: {
    list: () => req<{ docs: Doc[] }>("/api/docs"),
    create: (name: string, markdown: string) => req<{ id: string }>("/api/docs", json({ name, markdown })),
    get: (id: string) => req<Doc>(`/api/docs/${id}`),
    update: (id: string, name: string, markdown: string) =>
      req<{ id: string; updated: string }>(`/api/docs/${id}`, { ...json({ name, markdown }), method: "PUT" }),
    remove: (id: string) => req<{ ok: boolean }>(`/api/docs/${id}`, { method: "DELETE" }),
  },
  async download(name: string, markdown: string, format: "html" | "md") {
    const res = await fetch("/api/export", json({ name, markdown, format }));
    if (!res.ok) throw new Error("导出失败: " + res.status);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${name}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  },
};
