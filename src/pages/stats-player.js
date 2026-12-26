import { createElement } from "../components/foundation/element.js";
import { setPlayerCountry } from "../components/media/image.js";
import { mountStatsSection } from "../components/hltv/stats/section.js";
import { createStatsTeamLogos } from "../components/hltv/stats/team-logos.js";
import { decoratePlayerTables } from "../components/hltv/stats/player-tables.js";
import { setPortraitTeam, themePortrait } from "../components/media/player-portrait.js";
import { decorateStatsPortraits, rememberStatsColor } from "../components/hltv/stats/portraits.js";
import { decorateLineups } from "./stats-team.js";
import { dataAnchor } from "../components/navigation/link.js";
import { installUserscriptStyle } from "../core/styles.js";
import styles from "../components/hltv/stats/player.css";
import overviewStyles from "../components/hltv/stats/player-overview.css";
import { buildStatsWeaponChart } from "../components/hltv/stats-leaderboards/stats-weapon-chart.js";
import { installStatsOverviewStyles } from "../components/hltv/stats/styles.js";
import { addStatsTabs, mountStatsEvent } from "../components/hltv/stats/index-tabs.js";
import { location } from "../core/navigation.js";
import { pageBuilderRootId } from "../core/routes.js";
import { createListingDecorator } from "./stats-listing.js";
import { decorateLeaderboards } from "./stats-leaderboards.js";

function statsHeader(source, tools, title) {
  const hero = createElement("header", "md3ts-hero md3sp-header");
  const heading = createElement("div", "md3ts-copy");
  const context = tools?.querySelector(".context-item-name")?.textContent.trim();
  const overview = title ? null : source.querySelector(".context-tabs a[href]");
  const player = overview?.getAttribute("href")?.match(/^\/stats\/players\/(\d+)(?:\/([^/?#]+))?/);
  const name = source.querySelector(".player-summary-stat-box-left-nickname")?.textContent.trim() || context || player?.[2] || "Player";
  const isCompare = source.classList.contains("stats-player-compare");
  const active = source.querySelector(".context-tabs .selected")?.textContent.trim();
  const label = title || (isCompare ? "Player comparison" : overview ? name : "Counter-Strike statistics");
  if (overview) heading.append(createElement("span", "md3ts-kicker", active || "Player statistics"));
  heading.append(createElement("h1", "", label));
  hero.append(heading);
  if (player) {
    const href = source.querySelector('.player-summary-stat-box-left-btn[href^="/player/"]')?.getAttribute("href") ||
      "/player/" + player[1] + (player[2] ? "/" + player[2] : "");
    hero.append(dataAnchor(href, "md3ts-profile", "Player profile"));
  }

  return hero;
}

function watchImage(image, target) {
  const update = () => target.classList.toggle("md3sp-no-photo", !image.naturalWidth);
  image.addEventListener("error", update);
  image.addEventListener("load", update);
  image.loading = "eager";
  if (image.complete) update();
}

function decorateStats(source) {
  source.classList.add("md3sp-content");
  for (const cell of source.querySelectorAll("td.playerCol, .top-x-box:has(.playerPicture)")) {
    setPlayerCountry(cell.querySelector(".name") || cell, cell.querySelector("img.flag"));
  }
  if (source.classList.contains("stats-player-overview")) {
    const summary = source.querySelector(".player-summary-stat-box");
    const panel = summary?.querySelector(".player-summary-stat-box-left");
    if (panel) {
      setPlayerCountry(panel.querySelector(".player-summary-stat-box-left-text-wrapper"), panel.querySelector(".player-summary-stat-box-left-flag img.flag"));
      panel.classList.add("md3-portrait-backdrop");
      setPortraitTeam(source, summary, panel.querySelector(".player-summary-stat-box-left-team-logo"));
      rememberStatsColor(panel.querySelector(".player-summary-stat-box-left-team-logo-wrapper")?.href, summary);
      rememberStatsColor(panel.querySelector('a[href^="/player/"]')?.href, summary);
      for (const badge of panel.querySelectorAll(".player-summary-stat-box-left-banner-wrapper img")) {
        watchImage(badge, badge);
      }
    }
    decorateLineups(source);
    const portrait = panel?.querySelector(".player-summary-stat-box-left-bodyshot");
    if (portrait) {
      // Lazy loading can leave HLTV's absolutely positioned portrait at zero width.
      const wrapper = portrait.parentElement;
      const nickname = source.querySelector(".player-summary-stat-box-left-nickname")?.textContent.trim();
      wrapper.dataset.initial = nickname?.[0]?.toUpperCase() || "";
      watchImage(portrait, wrapper);
      themePortrait(portrait, panel.querySelector('a[href^="/player/"]')?.href || location.href);
    }
  }
  for (const link of source.querySelectorAll(".pagination-prev,.pagination-next")) {
    link.setAttribute("aria-label", link.classList.contains("pagination-prev") ? "Previous page" : "Next page");
    if (!link.hasAttribute("href")) link.setAttribute("aria-disabled", "true");
  }
  for (const tab of source.querySelectorAll(".stats-top-menu .tabs")) {
    tab.style.setProperty("--tab-count", String(tab.children.length));
  }
}

export function mountStatistics(rootId, label, header = statsHeader, decorate = decorateStats) {
  const style = createElement("style", "", rootId === "hltv-md3-player-stats-root" || header === statsIndexHeader ? styles + overviewStyles : styles);
  style.id = "hltv-md3-player-stats-styles";
  mountStatsSection(rootId, label, header, decorate);
  installUserscriptStyle(style);
}

export function rebuildStatsPlayerPage() {
  if (document.querySelector(".contentCol > .stats-player-compare")) {
    mountStatsIndex();
    return;
  }
  const teamLogos = createStatsTeamLogos(true);
  mountStatistics("hltv-md3-player-stats-root", "Player statistics", statsHeader, source => {
    decorateStats(source);
    decoratePlayerTables(source, location.href);
    teamLogos(source);
  });
}

function statsIndexHeader(source, tools) {
  source.parentElement.classList.add("md3so-index");
  const hero = statsHeader(source, tools, "Statistics");
  addStatsTabs(hero, source, tools);
  return hero;
}

export function mountStatsIndex() {
  const rootId = pageBuilderRootId(location.pathname);
  let listing, portraits;
  mountStatistics(rootId, "Statistics", statsIndexHeader, source => {
    decorateStats(source);
    mountStatsEvent(source);
    switch (source.parentElement.id) {
      case "hltv-md3-stats-root": decorateOverview(source); break;
      case "hltv-md3-leaderboards-root": decorateLeaderboards(source); break;
      case "hltv-md3-stats-listing-root":
        listing ??= createListingDecorator();
        listing(source);
        break;
    }
    portraits?.disconnect();
    portraits = decorateStatsPortraits(source);
  });
}

function decorateOverview(source) {
  installStatsOverviewStyles();
  const rankings = source.querySelector(":scope > .columns");
  const quick = source.querySelector(":scope > .stats-quick-navigation-container");
  const quickTitle = quick?.previousElementSibling;
  if (rankings && quick && quickTitle?.classList.contains("standard-headline")) {
    rankings.after(quickTitle, quick);
  }
  for (const title of source.querySelectorAll(":scope > .standard-headline, .columns > .col > .standard-headline, .stats-filter-title > .standard-headline")) {
    title.setAttribute("role", "heading");
    title.setAttribute("aria-level", "2");
  }
  const chart = buildStatsWeaponChart(source);
  const original = source.querySelector(':scope > .standard-box:has(.graph[data-chartjs-config])');
  if (chart && original && !source.querySelector(':scope > .md3s-chart-card')) {
    const heading = original.previousElementSibling;
    if (heading?.classList.contains('standard-headline')) heading.classList.add('md3so-chart-original');
    original.classList.add('md3so-chart-original');
    original.after(chart);
  }
}

export { statsHeader, decorateStats };
