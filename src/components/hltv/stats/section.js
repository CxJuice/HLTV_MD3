import { createElement } from "../../foundation/element.js";
import { PageMutationObserver } from "../../../core/resources.js";
import { installUserscriptStyle } from "../../../core/styles.js";
import { supportFilterMenus, installToolsToggle, decorateFilterControls } from "./filter-controls.js";
import styles from "../team-stats/team-stats.css";
import { prepareStatsTools } from "./tools.js";
import { installStatsSort } from "./table-sort.js";
import overviewStyles from "./overview.css";
import controlStyles from "./filter-controls.css";

function decorateSection(root, source, label, header, decorate) {
  const tools = root.querySelector(":scope > .md3ts-tools");
  const hero = header(source, tools);
  prepareStatsTools(source, tools);
  const previous = root.querySelector(":scope > .md3ts-hero");
  if (previous) previous.replaceWith(hero);
  else if (root.firstElementChild?.classList.contains("md3-event-tab-context")) root.firstElementChild.after(hero);
  else root.prepend(hero);
  const tabs = source.querySelector(":scope > .stats-top-menu");
  tabs?.setAttribute("role", "navigation");
  tabs?.setAttribute("aria-label", label);
  tabs?.querySelectorAll(".selected").forEach(tab => tab.setAttribute("aria-current", "page"));
  const advanced = source.querySelector(".stats-filter-advanced");
  const title = advanced?.querySelector(".stats-filter-advanced-title");
  if (title) {
    const details = createElement("details", "md3ts-advanced");
    // HLTV also marks the default Everyone role active. Only inspect the
    // displayed role, since every dropdown contains the Everyone option.
    details.open = Boolean(advanced.querySelector(
      ".stats-filter-chip.active:not(:has(> .stats-filter-chip-toggle .role-pill--everyone)), .stats-filter-chip-option.selected[data-chip-active]"
    ));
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
  decorateFilterControls(root);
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
    if (table.matches(".player-ratings-table:not(.no-sort)") && !table.querySelector("th.md3ts-sort")) installStatsSort(table);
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
  const style = createElement("style", "", [styles, overviewStyles, controlStyles].join("\n"));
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
    installToolsToggle(tools);
  }
  // Keep the original nodes and the direct contentCol > .stats-section relationship.
  // HLTV replaces just the section and sidebar when a filter is applied.
  supportFilterMenus(root);
  columns.classList.add("md3ts-mounted");
  decorateSection(root, source, label, header, decorate);
  let current = source;
  const tools = root.querySelector(":scope > .md3ts-tools");
  let currentSidebar = sidebar;
  const observer = new PageMutationObserver(() => {
    const next = root.querySelector(":scope > .stats-section");
    if (!next) return;
    const nextSidebar = tools?.querySelector("#stats-sidebar");
    if (next !== current) {
      current = next;
      decorateSection(root, next, label, header, decorate);
    } else if (nextSidebar && nextSidebar !== currentSidebar) {
      // Out-of-band sidebar swaps may arrive separately from the table.
      root.querySelector(":scope > .md3ts-hero")?.replaceWith(header(next, tools));
      prepareStatsTools(next, tools);
      decorateFilterControls(root);
    }
    currentSidebar = nextSidebar;
  });
  observer.observe(root, { childList: true });
  if (tools) observer.observe(tools, { childList: true });
}
