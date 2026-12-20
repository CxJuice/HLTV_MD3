import { createNativeButton } from "../components/actions/native-button.js";
import { createElement } from "../components/foundation/element.js";
import { openOriginal } from "./original-view.js";

// Use native controls here. Material components may not have started yet.
export function showLoadFailure(container, { destination, retry, stay, reloadPage }) {
  const message = createElement("p", "md3-load-error", "页面加载失败");
  message.setAttribute("role", "alert");
  const detail = createElement("p", "md3-load-hint", stay
    ? "已保留当前页面。确认后可在本标签页打开原站。"
    : "可以重试，或确认后在本标签页打开原站。");
  const actions = createElement("div", "md3-load-actions");
  const retryButton = createNativeButton({ label: "重试", onClick: retry });
  const original = createNativeButton({ label: "查看原始页面", onClick: () => {
    openOriginal(destination, stay);
  } });
  actions.append(retryButton);
  if (reloadPage) {
    detail.textContent = "互动页面未能在当前界面中启动。可以重试或整页加载，整页加载时可能短暂显示原站。";
    actions.append(createNativeButton({ label: "整页加载", onClick: reloadPage }));
  }
  actions.append(original);
  if (stay) actions.append(createNativeButton({ label: "留在当前页面", onClick: stay }));
  container.setAttribute("aria-label", "页面加载失败");
  container.replaceChildren(message, detail, actions);
  retryButton.focus({ preventScroll: true });
}
