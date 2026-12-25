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
import { PageMutationObserver, pageFrame, pageTimeout } from "../../../core/resources.js";
import { bilingual } from "../../../core/language.js";
import { currentMap, createLiveStatsView } from "./live-stats.js";

export function buildMatchStats(source, root) {
  const canStream = () => root.dataset.matchPhase !== "finished";
  if (!source.querySelector("#match-stats") &&
      !(canStream() && (source.querySelector("#scoreboardElement") || root.dataset.matchPhase === "live"))) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-stats" });
  section.id = "hltv-md3-match-stats";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", "Match stats"));
  const toolbar = createElement("div", "md3md-stats-toolbar");
  const tables = createElement("div", "md3md-stats-tables");
  tables.id = "hltv-md3-match-side-tables";
  const state = { map: "all", side: "totalstats", eco: false };
  let sourceStats, board, live, view, filters, menuKey, frame;
  let maps = [];
  let manual = false;
  const sideTabs = createTabs({ label: "Match statistics side", items: [["Both", "totalstats"], ["Terrorist", "tstats"], ["Counter-Terrorist", "ctstats"]].map(([label, value]) => ({ label, value, panel: tables.id })), onSelect: value => {
    manual = true;
    state.side = value;
    render();
  } });
  sideTabs.classList.add("md3md-side-filters");
  const eco = createLabeledSwitch({ label: "Eco-adjusted", ariaLabel: "Eco-adjusted statistics", className: "md3-result-switch", onChange: value => {
    manual = true;
    state.eco = value;
    render();
    revealContent(tables);
  } });
  toolbar.append(sideTabs, eco);
  section.append(header, toolbar, tables);

  // A KAST-only update in Normal mode need not change any scoreboard DOM.
  // Recheck just the selected live map, using the page's cancellable timer.
  let pendingRead = 0;
  function updateView() {
    const normal = view.update(live);
    if (!normal || pendingRead) return;
    pendingRead = pageTimeout(() => {
      pendingRead = 0;
      if (state.map === "live" && canStream() && section.isConnected) updateLive(board);
    }, 1000);
  }

  function render() {
    const current = state.map === "live" && live;
    sideTabs.hidden = !!current || !sourceStats;
    eco.hidden = !!current || !sourceStats?.querySelector(".toggle-eco-adjusted");
    if (current) {
      view ??= createLiveStatsView();
      view.mount(tables);
      updateView();
      return;
    }
    const dataset = Array.from(sourceStats?.querySelectorAll(".stats-content") || []).find(item => item.id === state.map + "-content");
    tables.replaceChildren();
    Array.from(dataset?.querySelectorAll("table." + state.side) || []).slice(0, 2).forEach(table => tables.append(buildMatchStatsTable(table, state.eco)));
    if (!tables.childElementCount) tables.append(createStatus({ tag: "p", className: "md3md-empty",
      label: !sourceStats && canStream() ? "Waiting for live data" : "No statistics are available for this selection.", kind: "status" }));
  }

  function select(value) {
    manual = true;
    if (state.map === value) return;
    state.map = value;
    render();
    revealContent(tables);
  }

  function refresh(official = false) {
    const next = canStream() && currentMap(board);
    // Once HLTV publishes this map, its official table supersedes the feed.
    const published = next?.map && maps.find(item => item.label.toLowerCase() === next.map.toLowerCase());
    live = next && !published ? next : null;
    const key = live?.map ?? null;
    if (!official && key === menuKey) {
      if (live && state.map === "live") updateView();
      return;
    }
    menuKey = key;
    const items = maps.slice();
    if (live) items.push({ value: "live", label: [live.map, bilingual("Live", "进行中")].filter(Boolean).join(" · ") });
    if (state.map === "live" && published) state.map = published.value;
    if (live && !manual) state.map = "live";
    if (!items.some(item => item.value === state.map)) state.map = items[0]?.value || "all";
    filters?.remove();
    filters = createFilterSet({ label: "Map", items: items.map(item => ({ ...item, selected: item.value === state.map })), onSelect: select });
    filters.hidden = !items.length;
    eco.before(filters);
    render();
  }
  function updateLive(host) {
    board = host;
    if (!frame) frame = pageFrame(() => {
      frame = 0;
      refresh();
    });
  }

  function readOfficial() {
    const detailed = sourceStats?.querySelector('a[href*="/stats/matches/"]');
    const link = header.querySelector(".md3md-action");
    if (!detailed) link?.remove();
    else if (!link) header.append(dataAnchor(detailed.getAttribute("href"), "md3md-action", "Detailed stats"));
    else link.href = detailed.href;
    maps = Array.from(sourceStats?.querySelectorAll(".stats-menu-link") || []).map(item => {
      const full = item.querySelector(".dynamic-map-name-full");
      const short = item.querySelector(".dynamic-map-name-short");
      return { label: nodeText(full) || nodeText(short), value: full?.id || short?.id };
    }).filter(item => item.value);
    refresh(true);
  }
  const officialObserver = new PageMutationObserver(readOfficial);
  function bindOfficial() {
    const next = source.querySelector("#match-stats");
    if (sourceStats === next) return;
    sourceStats = next;
    officialObserver.disconnect();
    if (next) officialObserver.observe(next, { childList: true, subtree: true, characterData: true });
    readOfficial();
  }
  bindOfficial();
  if (canStream()) {
    new PageMutationObserver(() => updateLive(board)).observe(root, { attributes: true, attributeFilter: ["data-match-phase"] });
    // The first official stats block may arrive only after map one ends.
    new PageMutationObserver(records => {
      if (sourceStats && source.contains(sourceStats)) return;
      if (sourceStats || records.some(record => Array.from(record.addedNodes).some(node =>
        node.id === "match-stats" || node.querySelector?.("#match-stats")))) bindOfficial();
    }).observe(source, { childList: true, subtree: true });
  }
  return { section, updateLive };
}
