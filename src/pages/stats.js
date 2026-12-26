import { createPageRoot } from "../layout/page-root.js";
import { createElement } from "../components/foundation/element.js";
import { buildStatsEventContext } from "../components/hltv/forum-thread/stats-event-context.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText } from "../data/source.js";
import { buildStatsLeaderboard } from "../components/hltv/stats-leaderboards/stats-leaderboard.js";
import { buildStatsWeaponChart } from "../components/hltv/stats-leaderboards/stats-weapon-chart.js";
import { createCard } from "../components/containment/card.js";
import { installStatsOverviewStyles, installStatsDataPageStyles } from "../components/hltv/stats/styles.js";
import { safeStatsPageHref } from "../components/hltv/stats/model.js";
import { renderProfileChart } from "../components/hltv/profile/chart.js";
import { mountStatsIndex } from "./stats-player.js";
import { buildOverviewFilters, buildListingFilters } from "../components/hltv/stats/legacy-filters.js";
import { buildStatsTable } from "../components/hltv/stats/listing-table.js";

function appendStatsNavigation(target, prefix, resolveHref) {
  const navSource = document.querySelector(".leftCol .stats-section");
  const navLinks = Array.from(navSource?.querySelectorAll("a.sidebar-single-line-item[href]") || []);
  if (navLinks.length) {
    const nav = createElement("nav", prefix + "-nav");
    nav.setAttribute("aria-label", "Statistics sections");
    navLinks.forEach((item) => {
      const href = resolveHref(item.getAttribute("href"));
      if (href == null) return;
      const link = dataAnchor(href, prefix + "-nav-link", item.textContent.replace(/\s+/g, " ").trim());
      if (item.classList.contains("selected")) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
      nav.append(link);
    });
    target.append(nav);
  }
}

function rebuildStatsOverview() {
  const widthControl = document.querySelector(".bgPadding .widthControl");
  const source = widthControl?.querySelector(":scope > .colCon .contentCol .stats-section");
  const sourceLayout = widthControl?.querySelector(":scope > .colCon");
  if (!widthControl || !source || !sourceLayout || widthControl.querySelector("#hltv-md3-stats-root")) return;
  if (sourceLayout.querySelector("#stats-sidebar") || source.querySelector(":scope > .stats-filters .stats-filter-chip-toggle")) {
    mountStatsIndex();
    return;
  }
  const root = createPageRoot("stats", "md3-stats-root", "Counter-Strike statistics overview");
  const eventContext = buildStatsEventContext(source);
  if (eventContext) root.append(eventContext);
  const layout = createElement("div", "md3s-layout");
  const main = createElement("div", "md3s-main");
  const intro = createElement("section", "md3s-intro");
  const titleRow = createElement("div", "md3s-title-row");
  titleRow.append(createElement("h1", "md3s-title", "Counter-Strike statistics"));
  appendStatsNavigation(titleRow, "md3s", href => href);
  intro.append(titleRow);
  const quickSource = source.querySelector(".stats-quick-navigation-container");
  const quickLinks = Array.from(quickSource?.querySelectorAll("a.stats-quick-navigation[href]") || []);
  if (quickLinks.length) {
    const quick = createElement("nav", "md3s-quick-nav");
    quick.setAttribute("aria-label", "Quick statistics");
    quickLinks.forEach((item) => quick.append(dataAnchor(item.getAttribute("href"), "md3s-quick-link", item.textContent.replace(/\s+/g, " ").trim())));
    intro.append(quick);
  }
  main.append(intro);
  const rankings = source.querySelector(".columns");
  if (rankings) {
    const grid = createElement("div", "md3s-leaderboards");
    Array.from(rankings.querySelectorAll(":scope > .col")).forEach((column) => {
      const title = sourceText(column, [":scope > .standard-headline"]) || "Top statistics";
      const section = buildStatsLeaderboard(column, title);
      if (section) grid.append(section);
    });
    if (grid.childElementCount) main.append(grid);
  }
  const weaponChart = buildStatsWeaponChart(source);
  if (weaponChart) main.append(weaponChart);
  layout.append(buildOverviewFilters(source), main);
  root.append(layout);
  widthControl.classList.add("md3-stats-mounted");
  widthControl.append(root);
  installStatsOverviewStyles();
}

function rebuildStatsDataPage() {
  const widthControl = document.querySelector(".bgPadding .widthControl");
  const sourceLayout = widthControl?.querySelector(":scope > .colCon");
  const source = sourceLayout?.querySelector(".contentCol .stats-section");
  if (!widthControl || !sourceLayout || !source || widthControl.querySelector("#hltv-md3-stats-listing-root")) return;
  if (sourceLayout.querySelector("#stats-sidebar") || source.matches(".stats-event-aces, .stats-event-clutches") ||
      source.querySelector(":scope > .stats-filters .stats-filter-chip-toggle")) {
    mountStatsIndex();
    return;
  }
  const root = createPageRoot("stats-listing", "md3sl-root", "Counter-Strike statistics data");
  const layout = createElement("div", "md3sl-layout");
  const main = createElement("div", "md3sl-main");
  const intro = createCard({ tag: "section", className: "md3sl-card md3sl-intro", label: void 0 });
  const title = sourceText(source, ["h1", ".standard-headline"]) || "Statistics";
  intro.append(createElement("h1", "md3sl-title", title));
  appendStatsNavigation(intro, "md3sl", href => safeStatsPageHref(href) || null);
  main.append(intro);
  const sourceTable = source.querySelector("table.stats-table");
  if (sourceTable) main.append(buildStatsTable(sourceTable));
  else appendMapCharts(main, source);
  const aside = buildListingFilters(source);
  if (aside) layout.append(aside);
  layout.append(main);
  root.append(layout);
  widthControl.classList.add("md3-stats-listing-mounted");
  widthControl.append(root);
  installStatsDataPageStyles();
}

function appendMapCharts(main, source) {
  const mapNavigation = source.querySelector(".maps-navigation");
  const mapLinks = Array.from(mapNavigation?.querySelectorAll("a[href]") || []);
  if (mapLinks.length) {
    const mapCard = createCard({ tag: "section", className: "md3sl-card md3sl-map-card", label: void 0 });
    mapCard.append(createElement("h2", "md3sl-card-title", "Maps"));
    const mapGrid = createElement("nav", "md3sl-map-grid");
    mapGrid.setAttribute("aria-label", "Maps");
    mapLinks.forEach((item) => {
      const href = safeStatsPageHref(item.getAttribute("href"));
      if (href) mapGrid.append(dataAnchor(href, "md3sl-map-link", item.textContent.replace(/\s+/g, " ").trim()));
    });
    mapCard.append(mapGrid);
    main.append(mapCard);
  }
  const chartHosts = Array.from(new Set(Array.from(source.querySelectorAll("[data-chartjs-config] canvas")).map((canvas) => canvas.closest("[data-chartjs-config]")).filter(Boolean)));
  chartHosts.forEach((host) => {
    const canvas = host.querySelector("canvas");
    const heading = sourceText(host, [".standard-headline", "h2", "h3"]) || "Statistics chart";
    const chart = canvas ? renderProfileChart(canvas) : null;
    if (!chart) return;
    const card = createCard({ tag: "section", className: "md3sl-card md3sl-chart-card", label: void 0 });
    card.append(createElement("h2", "md3sl-card-title", heading), chart);
    main.append(card);
  });
}

export {
  rebuildStatsDataPage,
  rebuildStatsOverview
};
