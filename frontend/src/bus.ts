type Handler = (markdown: string) => void;

let handler: Handler | null = null;

/** 跨视图通信：文档库把内容塞回主编辑器 */
export const bus = {
  setEditorValue(md: string) {
    handler?.(md);
  },
  onSetEditorValue(h: Handler) {
    handler = h;
  },
};
