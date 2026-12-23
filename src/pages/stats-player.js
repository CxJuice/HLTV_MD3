import { createElement } from "../components/foundation/element.js";
import { setPlayerCountry } from "../components/media/image.js";
import { createIcon } from "../components/foundation/svg.js";
import { mountStatsSection } from "../components/hltv/stats/section.js";
import { addStatsAgeFilter } from "../components/hltv/stats/age-filter.js";
import { setPortraitTeam, themePortrait } from "../components/media/player-portrait.js";
import { decorateStatsPortraits, rememberStatsColor } from "../components/hltv/stats/portraits.js";
import { decorateLineups } from "./stats-team.js";
import { dataAnchor } from "../components/navigation/link.js";
import { installUserscriptStyle } from "../core/styles.js";
import styles from "../components/hltv/stats/player.css";
import overviewStyles from "../components/hltv/stats/player-overview.css";
import statsOverviewStyles from "../components/hltv/stats/overview.css";
import { buildStatsWeaponChart } from "../components/hltv/stats-leaderboards/stats-weapon-chart.js";
import { installStatsOverviewStyles } from "../components/hltv/stats/styles.js";
import { addStatsTabs, mountStatsEvent } from "../components/hltv/stats/index-tabs.js";
import { eventTabRouteId, location } from "../core/navigation.js";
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
      themePortrait(portrait);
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
  mountStatistics("hltv-md3-player-stats-root", "Player statistics");
}

// Compare the default and first alternative. Reading a single href would
// mistake an inherited parameter (e.g. csVersion=CS2) for the filter itself.
function statsFilterKey(group, prefix = "") {
  const [first, second] = group.querySelectorAll("a[href]");
  if (!second) return "";
  const base = new URL(first.href).searchParams;
  const alternate = new URL(second.href).searchParams;
  return ["matchType", "playoffMatchType", "startDate", "rankingFilter", "maps", "csVersion", "valveRanked"]
    .find(key => base.get(prefix + key) !== alternate.get(prefix + key)) || "";
}

function prepareStatsTools(source, tools) {
  const scope = source.querySelector(".stats-filter-chip-option[href]")?.href || location.href;
  const singleEvent = Boolean(eventTabRouteId(scope));
  const primary = new Set();
  for (const chips of source.querySelectorAll(".stats-filter-menu > .stats-filter-chips")) {
    const second = chips.closest(".compare-card + .compare-card");
    const scoped = second ? new URL(scope).searchParams.getAll("p2event").length === 1 : singleEvent;
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", "Match filters");
    for (const chip of chips.querySelectorAll(":scope > .stats-filter-chip")) {
      const key = statsFilterKey(chip, second ? "p2" : "");
      if (!key) continue;
      primary.add(key);
      // An active restriction remains visible so it can be removed.
      chip.classList.toggle("md3so-event-default", scoped && ["matchType", "startDate", "csVersion"].includes(key));
    }
  }
  if (!tools) return;
  // An event context shifts every sidebar level. Discover boxes by content.
  for (const box of tools.querySelectorAll("#stats-sidebar > .sidebar-box")) {
    if (box.querySelector(".context-item")) box.classList.add("md3so-context");
    if (box.querySelector(".search-input-con")) box.classList.add("md3so-search");
    const versions = box.querySelector(".filter-column-content:has(> a[href*='csVersion=CS2'])");
    if (versions && !box.querySelector(".filter-column-header, .md3so-filter-group") && statsFilterKey(versions) === "csVersion") {
      box.classList.add("md3so-versions");
      const selected = versions.querySelector("a.selected");
      const active = selected && selected !== versions.querySelector("a[href]");
      box.classList.toggle("md3so-duplicate", primary.has("csVersion") || (singleEvent && !active));
    }
  }
  for (const link of tools.querySelectorAll(".context-item .deselect")) {
    link.setAttribute("aria-label", "Remove filter");
    link.querySelector(".fa-times")?.replaceWith(createIcon("M6 6l12 12M6 18L18 6"));
  }
  let index = 0;
  for (const title of tools.querySelectorAll(".filter-column-con > .filter-column-header")) {
    const options = title.nextElementSibling;
    if (!options?.classList.contains("filter-column-content")) continue;
    const button = createElement("button", "md3so-filter-group");
    const valve = statsFilterKey(options) === "valveRanked";
    const selected = options.querySelector("a.selected");
    const active = selected && selected !== options.querySelector("a[href]");
    button.append(createElement("span", "", valve && active ? "Valve" : title.textContent.trim()));
    if (active) {
      button.classList.add("is-selected");
      button.append(createElement("span", "md3so-choice", selected.textContent.trim()));
    }
    if (valve) {
      options.classList.add("md3so-valve");
      button.classList.add("md3so-valve");
      selected?.setAttribute("aria-current", "true");
    }
    button.type = "button";
    options.id ||= "md3so-options-" + index++;
    options.hidden = true;
    options.classList.add("md3so-options");
    addStatsAgeFilter(options, button);
    button.setAttribute("aria-controls", options.id);
    button.setAttribute("aria-expanded", "false");
    const anchor = createElement("div", "md3so-filter-anchor");
    title.replaceWith(anchor);
    anchor.append(button, options);
  }
  for (const button of tools.querySelectorAll(".md3so-filter-group")) {
    const options = button.nextElementSibling;
    const key = statsFilterKey(options);
    button.hidden = primary.has(key) || (singleEvent && ["matchType", "startDate", "valveRanked"].includes(key) && !button.classList.contains("is-selected"));
    if (button.hidden) {
      options.hidden = true;
      button.setAttribute("aria-expanded", "false");
    }
  }
}

function statsIndexHeader(source, tools) {
  source.parentElement.classList.add("md3so-index");
  const hero = statsHeader(source, tools, "Statistics");
  addStatsTabs(hero, source, tools);
  prepareStatsTools(source, tools);
  if (tools) {
    const toggle = source.parentElement.querySelector(":scope > .md3ts-toggle");
    toggle.hidden = !tools.querySelector("#stats-sidebar > :not(.md3so-original-nav, .md3so-duplicate)");
    tools.hidden = toggle.hidden || toggle.getAttribute("aria-expanded") !== "true";
  }
  return hero;
}

export function mountStatsIndex() {
  const rootId = pageBuilderRootId(location.pathname);
  let listing;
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
    decorateStatsPortraits(source);
  });
  const style = createElement('style', '', statsOverviewStyles);
  style.id = 'hltv-md3-stats-modern-overview-styles';
  installUserscriptStyle(style);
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
