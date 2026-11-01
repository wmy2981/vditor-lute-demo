export interface View {
  /** 导航 id */
  id: string;
  title: string;
  desc: string;
  /** 首次进入时调用 */
  mount: (host: HTMLElement) => void | Promise<void>;
}
