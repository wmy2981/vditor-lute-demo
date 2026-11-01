type Attrs = Record<string, unknown>;

export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Attrs = {},
  ...children: (Node | string | null | undefined)[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === "class") node.className = String(v);
    else if (k === "html") node.innerHTML = String(v);
    else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v as EventListener);
    } else node.setAttribute(k, v === true ? "" : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined) node.append(c);
  return node;
}

export function btn(label: string, onClick: () => void | Promise<void>, cls = "btn"): HTMLButtonElement {
  const b = el("button", { class: cls, type: "button" }, label);
  b.addEventListener("click", async () => {
    b.disabled = true;
    try {
      await onClick();
    } finally {
      b.disabled = false;
    }
  });
  return b;
}

export function field(label: string, control: HTMLElement): HTMLElement {
  return el("label", { class: "field" }, el("span", { class: "field-label" }, label), control);
}

export function select<T extends string>(
  options: { value: T; label: string }[],
  value: T,
  onChange: (v: T) => void,
): HTMLSelectElement {
  const s = el("select", { class: "select" });
  for (const o of options) {
    const opt = el("option", { value: o.value }, o.label);
    if (o.value === value) opt.selected = true;
    s.append(opt);
  }
  s.addEventListener("change", () => onChange(s.value as T));
  return s;
}

export function checkbox(label: string, checked: boolean, onChange: (v: boolean) => void): HTMLElement {
  const input = el("input", { type: "checkbox", class: "checkbox" });
  input.checked = checked;
  input.addEventListener("change", () => onChange(input.checked));
  return el("label", { class: "check" }, input, el("span", {}, label));
}

export function codeBlock(text = "", title = ""): { node: HTMLElement; pre: HTMLPreElement } {
  const pre = el("pre", { class: "out" }, text);
  const node = el("div", { class: "out-wrap" }, title ? el("div", { class: "out-title" }, title) : "", pre);
  return { node, pre };
}

export class Logger {
  private lines = 0;
  constructor(private readonly pre: HTMLPreElement) {}

  log(kind: string, text: string) {
    const time = new Date().toLocaleTimeString("zh-CN", { hour12: false });
    this.pre.textContent = `[${time}] ${kind} · ${text}\n${this.pre.textContent ?? ""}`;
    if (++this.lines > 300) {
      this.pre.textContent = this.pre.textContent!.split("\n").slice(0, 300).join("\n");
    }
  }

  clear() {
    this.pre.textContent = "";
    this.lines = 0;
  }
}
