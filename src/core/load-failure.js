import { createNativeButton } from "../components/actions/native-button.js";
import { createElement } from "../components/foundation/element.js";

// Use native controls here. Material components may not have started yet.
export function showLoadFailure(container, { destination, retry, stay }) {
  const message = createElement("p", "md3-load-error", "页面加载失败");
  message.setAttribute("role", "alert");
  const detail = createElement("p", "md3-load-hint", stay
    ? "已保留当前页面。确认后可在本标签页打开原站。"
    : "可以重试，或确认后在本标签页打开原站。");
  const actions = createElement("div", "md3-load-actions");
  const retryButton = createNativeButton({ label: "重试", onClick: retry });
  const original = createNativeButton({ label: "查看原始页面", onClick: () => {
    if (!window.confirm("将在当前标签页打开 HLTV 原始页面。插件样式和内容过滤将不生效，可能显示广告或菠菜内容。确定继续吗？")) return;
    const url = new URL(destination);
    url.searchParams.set("hltv-md3-source", "1");
    // Restore the previous view before leaving so Back never reopens the error.
    stay?.();
    window.location.assign(url.href);
  } });
  actions.append(retryButton, original);
  if (stay) actions.append(createNativeButton({ label: "留在当前页面", onClick: stay }));
  container.setAttribute("aria-label", "页面加载失败");
  container.replaceChildren(message, detail, actions);
  retryButton.focus({ preventScroll: true });
}
