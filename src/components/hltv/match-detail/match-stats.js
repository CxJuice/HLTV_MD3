import { createStatus } from "../../communication/status.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { revealContent } from "../../foundation/motion.js";
import { dataAnchor } from "../../navigation/link.js";
import { buildMatchStatsTable } from "./match-stats-table.js";
import { createTabs } from "../../navigation/tabs.js";
import { nodeText } from "../../foundation/text.js";
import { createFilterSet } from "../../selection/chips.js";
import { createLabeledSwitch } from "../../selection/switch.js";
import { PageMutationObserver } from "../../../core/resources.js";
function buildMatchStats(source) {
  const sourceStats = source.querySelector("#match-stats");
  if (!sourceStats) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-stats", label: void 0 });
  section.id = "hltv-md3-match-stats";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", "Match stats"));
  const detailed = sourceStats.querySelector('a[href*="/stats/matches/"]');
  if (detailed) header.append(dataAnchor(detailed.getAttribute("href"), "md3md-action", "Detailed stats"));
  const toolbar = createElement("div", "md3md-stats-toolbar");
  const tables = createElement("div", "md3md-stats-tables");
  tables.id = "hltv-md3-match-side-tables";
  const state = { map: "all", side: "totalstats", eco: false };
  const refresh = () => {
    const dataset = Array.from(sourceStats.querySelectorAll(".stats-content")).find((item) => item.id === state.map + "-content");
    tables.replaceChildren();
    Array.from(dataset?.querySelectorAll("table." + state.side) || []).slice(0, 2).forEach((table) => tables.append(buildMatchStatsTable(table, state.eco)));
    if (!tables.childElementCount) tables.append(createStatus({tag:"p",className:"md3md-empty",label:"No statistics are available for this selection.",kind:"status"}));
    toolbar.querySelectorAll("button").forEach((button) => {
      const selected = button.dataset.filter === "eco" ? state.eco : state[button.dataset.filter] === button.dataset.value;
      button.setAttribute("aria-pressed", String(selected));
    });
  };
  const sideTabs = createTabs({ label: "Match statistics side", items: [["Both", "totalstats"], ["Terrorist", "tstats"], ["Counter-Terrorist", "ctstats"]].map(([label, value]) => ({ label, value, panel: tables.id })), onSelect: (value) => {
    state.side = value;
    refresh();
  } });
  sideTabs.classList.add("md3md-side-filters");
  const mapItems = Array.from(sourceStats.querySelectorAll(".stats-menu-link")).map((item) => {
    const full = item.querySelector(".dynamic-map-name-full");
    const short = item.querySelector(".dynamic-map-name-short");
    return { label: nodeText(full) || nodeText(short), value: full?.id || short?.id, selected: (full?.id || short?.id) === "all" };
  }).filter((item) => item.value);
  toolbar.append(sideTabs, createFilterSet({ label: "Map", items: mapItems, onSelect: (value) => {
    if (state.map === value) return;
    state.map = value;
    refresh();
    revealContent(tables);
  } }));
  if (sourceStats.querySelector(".toggle-eco-adjusted")) toolbar.append(createLabeledSwitch({ label: "Eco-adjusted", ariaLabel: "Eco-adjusted statistics", className: "md3-result-switch", onChange: (value) => {
    state.eco = value;
    refresh();
    revealContent(tables);
  } }));
  section.append(header, toolbar, tables);
  refresh();
  new PageMutationObserver(refresh).observe(sourceStats, { childList: true, subtree: true, characterData: true });
  return { section, refresh };
}
export {
  buildMatchStats
};
