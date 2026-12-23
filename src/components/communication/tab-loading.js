import { bilingual } from "../../core/language.js";
import { protectInterface } from "../../core/browser-translation.js";
import { createElement } from "../foundation/element.js";
import { createNativeButton } from "../actions/native-button.js";
import { panelSkeleton } from "./panel-skeleton.js";

function fillSkeleton(overlay, { row, label, path }) {
  const status = createElement("div", "md3-tab-status");
  const message = label ? bilingual("Loading " + label + "…", "正在加载" + label + "…")
    : bilingual("Loading…", "正在加载…");
  const text = createElement("span", "", message);
  text.setAttribute("role", "status");
  status.append(createElement("span", "md3-tab-spinner"), text);
  const content = panelSkeleton(row, path);
  const tools = content.querySelector(".sk-tools");
  if (tools) {
    // Use the real toolbar slot instead of adding a row above the table.
    content.removeAttribute("aria-hidden");
    tools.prepend(status);
    overlay.append(content);
  } else overlay.append(status, content);
  return status;
}

export function showTabLoading(view, anchor, cancelNavigation) {
  // The owner places the mask above the active full-viewport route frame.
  // Mark it explicitly so the prepaint guard can keep hiding unknown nodes.
  const overlay = createElement("div");
  overlay.dataset.hltvMd3Ui = "true";
  protectInterface(overlay);
  const bar = view.document.getElementById("hltv-md3-appbar");
  if (!anchor) {
    // Some filter/history swaps have no tab row to anchor a panel to.
    overlay.id = "hltv-md3-navigation-progress";
    overlay.setAttribute("role", "progressbar");
    overlay.setAttribute("aria-label", bilingual("Loading tab", "正在加载标签页"));
    overlay.style.setProperty("top", (bar?.getBoundingClientRect().bottom || 0) + "px", "important");
    document.documentElement.append(overlay);
    return () => overlay.remove();
  }

  overlay.id = "hltv-md3-tab-loading";
  const { row } = anchor;
  const panel = row.closest(".md3-event-tab-context, .md3ts-hero, [data-hltv-md3-route]") || view.document.documentElement;
  const position = () => {
    // Keep the last bounds if a section observer has already replaced the row.
    if (!row.isConnected || !row.getClientRects().length) return;
    const bounds = panel.getBoundingClientRect();
    const top = Math.max(0, bar?.getBoundingClientRect().bottom || 0, row.getBoundingClientRect().bottom);
    overlay.style.top = Math.ceil(top) + "px";
    overlay.style.paddingLeft = Math.max(16, bounds.left) + "px";
    overlay.style.paddingRight = Math.max(16, document.documentElement.clientWidth - bounds.right) + "px";
  };
  position();
  const status = fillSkeleton(overlay, anchor);
  document.documentElement.append(overlay);
  const listeners = new AbortController();
  const { signal } = listeners;
  view.addEventListener("scroll", position, { passive: true, signal });
  view.addEventListener("resize", position, { signal });
  const escape = event => {
    if (event.key === "Escape" && !event.isComposing) cancelNavigation();
  };
  view.addEventListener("keydown", escape, { signal });
  if (view !== window) window.addEventListener("keydown", escape, { signal });
  const timer = window.setTimeout(() => {
    status.append(createNativeButton({ label: bilingual("Cancel", "取消"), onClick: cancelNavigation }));
  }, 1200);
  return () => {
    listeners.abort();
    window.clearTimeout(timer);
    overlay.remove();
  };
}
