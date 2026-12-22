import { bilingual } from './language.js';
import { createNativeButton } from "../components/actions/native-button.js";
import { createElement } from "../components/foundation/element.js";
import { openOriginal } from "./original-view.js";

// Use native controls here. Material components may not have started yet.
export function showLoadFailure(container, { destination, retry, stay, reloadPage }) {
  const message = createElement("p", "md3-load-error", bilingual("Page failed to load", "页面加载失败"));
  message.setAttribute("role", "alert");
  const detail = createElement("p", "md3-load-hint", stay
    ? bilingual("Your current page is still open. You can confirm to view the original page in this tab.", "已保留当前页面。确认后可在本标签页打开原站。")
    : bilingual("Retry or confirm to open the original page in this tab.", "可以重试，或确认后在本标签页打开原站。"));
  const actions = createElement("div", "md3-load-actions");
  const retryButton = createNativeButton({ label: bilingual("Retry", "重试"), onClick: retry });
  const original = createNativeButton({ label: bilingual("View original page", "查看原始页面"), onClick: () => {
    openOriginal(destination, stay);
  } });
  actions.append(retryButton);
  if (reloadPage) {
    detail.textContent = bilingual("This interactive page could not start. Retry or reload the full page. Reloading may briefly show the original site.", "互动页面未能在当前界面中启动。可以重试或整页加载，整页加载时可能短暂显示原站。");
    actions.append(createNativeButton({ label: bilingual("Reload full page", "整页加载"), onClick: reloadPage }));
  }
  actions.append(original);
  if (stay) actions.append(createNativeButton({ label: bilingual("Stay on this page", "留在当前页面"), onClick: stay }));
  container.setAttribute("aria-label", bilingual("Page failed to load", "页面加载失败"));
  container.replaceChildren(message, detail, actions);
  retryButton.focus({ preventScroll: true });
}
