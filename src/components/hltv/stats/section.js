import { createElement } from "../../foundation/element.js";
import { pageFrame, pageListen, PageMutationObserver } from "../../../core/resources.js";
import { installUserscriptStyle } from "../../../core/styles.js";
import styles from "../team-stats/team-stats.css";

// Native handlers normally own these menus. If they did not respond to a click,
// expose the original option links, including every active query parameter.
function supportFilterMenus(root) {
  let fallback;
  let pending;
  function close() {
    if (!fallback) return;
    fallback.menu.classList.add("hidden");
    fallback.button.setAttribute("aria-expanded", "false");
    fallback = null;
  }
  pageListen(document, "keydown", event => {
    if (event.key !== "Escape") return;
    // A fast Escape can dismiss the native menu before the fallback frame runs.
    pending = null;
    if (!fallback) return;
    fallback.button.focus();
    close();
  }, true);
  pageListen(document, "click", event => {
    pending = null;
    const button = event.target.closest?.(".stats-filter-chip-toggle");
    if (fallback?.menu.contains(event.target)) return;
    const closing = button && button === fallback?.button;
    close();
    if (!button || closing || !root.contains(button)) return;
    const menu = button.parentElement.querySelector(".stats-filter-chip-options");
    if (!menu?.classList.contains("hidden")) return;
    const request = { button, menu };
    pending = request;
    pageFrame(() => {
      if (pending !== request) return;
      pending = null;
      if (!menu.isConnected || !menu.classList.contains("hidden") || button.getAttribute("aria-expanded") === "true") return;
      close();
      fallback = request;
      menu.classList.remove("hidden");
      button.setAttribute("aria-expanded", "true");
      menu.style.left = "0";
      const box = menu.getBoundingClientRect();
      const shift = Math.min(0, document.documentElement.clientWidth - 12 - box.right);
      menu.style.left = Math.max(12 - box.left, shift) + "px";
    });
  }, true);
}

function decorateSection(root, source, label, header, decorate) {
  const tools = root.querySelector(":scope > .md3ts-tools");
  const hero = header(source, tools);
  root.querySelector(":scope > .md3ts-hero")?.remove();
  root.prepend(hero);
  const tabs = source.querySelector(":scope > .stats-top-menu");
  tabs?.setAttribute("role", "navigation");
  tabs?.setAttribute("aria-label", label);
  tabs?.querySelectorAll(".selected").forEach(tab => tab.setAttribute("aria-current", "page"));
  const advanced = source.querySelector(".stats-filter-advanced");
  const title = advanced?.querySelector(".stats-filter-advanced-title");
  if (title) {
    const details = createElement("details", "md3ts-advanced");
    details.open = Boolean(advanced.querySelector(".stats-filter-chip.active, .stats-filter-chip-option.selected[data-chip-active]"));
    // An earlier collapsed preference must not hide an active opponent or side.
    if (details.open) details.dataset.md3TransientDisclosure = "";
    const summary = createElement("summary");
    title.replaceWith(summary);
    const extra = title.querySelector(".stats-filter-title-chips");
    if (extra) advanced.prepend(extra);
    summary.append(...title.childNodes);
    advanced.before(details);
    details.append(summary, advanced);
  }
  decorate(source);
  for (const button of source.querySelectorAll(".stats-table-padding-button")) {
    const density = button.classList.contains("stats-table-small-padding") ? "Compact" :
      button.classList.contains("stats-table-large-padding") ? "Comfortable" : "Default";
    button.title = density + " rows";
    button.setAttribute("aria-label", button.title);
    if (button.matches("button")) continue;
    button.tabIndex = 0;
    button.setAttribute("role", "button");
    button.addEventListener("keydown", event => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        button.click();
      }
    });
  }
  for (const table of source.querySelectorAll(":scope > table.stats-table, :scope > .fullCareer > table.stats-table")) {
    const scroll = createElement("div", "md3ts-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", table.previousElementSibling?.querySelector(".standard-headline")?.textContent.trim() || label);
    table.before(scroll);
    scroll.append(table);
  }
}

export function mountStatsSection(rootId, label, header, decorate) {
  const source = document.querySelector(".colCon > .contentCol > .stats-section");
  const columns = source?.closest(".colCon");
  if (!columns || columns.querySelector(".md3ts-root")) return;
  const style = createElement("style", "", styles);
  style.id = "hltv-md3-team-stats-styles";
  installUserscriptStyle(style);
  const root = source.parentElement;
  root.classList.add("md3ts-root");
  root.setAttribute("role", "main");
  root.id = rootId;
  const sidebar = columns.querySelector("#stats-sidebar");
  if (sidebar) {
    const tools = createElement("aside", "md3ts-tools");
    tools.id = "md3ts-tools";
    tools.hidden = true;
    tools.append(sidebar);
    source.before(tools);
  }
  // Keep the original nodes and the direct contentCol > .stats-section relationship.
  // HLTV replaces just the section and sidebar when a filter is applied.
  supportFilterMenus(root);
  columns.classList.add("md3ts-mounted");
  decorateSection(root, source, label, header, decorate);
  let current = source;
  new PageMutationObserver(() => {
    const next = root.querySelector(":scope > .stats-section");
    if (!next || next === current) return;
    current = next;
    decorateSection(root, next, label, header, decorate);
  }).observe(root, { childList: true });
}
