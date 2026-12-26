import { setPlayerCountry } from "../components/media/image.js";
import { themePortrait } from "../components/media/player-portrait.js";
import { applyStatsColor } from "../components/hltv/stats/portraits.js";
import { createElement } from "../components/foundation/element.js";
import { dataAnchor } from "../components/navigation/link.js";
import { teamMapRecord, mapScopeLabel } from "../components/hltv/team-stats/record.js";
import { mountStatsSection } from "../components/hltv/stats/section.js";
import { createStatsTeamLogos, rememberStatsCrest } from "../components/hltv/stats/team-logos.js";
import { flushCrests } from "../components/media/crest-cache.js";
import { location } from "../core/navigation.js";

function addRecord(hero, metrics) {
  const label = Array.from(metrics.querySelectorAll(".small-label-below"))
    .find(node => /wins\s*\/\s*draws\s*\/\s*losses/i.test(node.textContent));
  const record = teamMapRecord(label?.parentElement.querySelector(".large-strong")?.textContent || "");
  if (!record) return;
  const row = createElement("div", "md3ts-record");
  const bar = createElement("div", "md3ts-bar");
  bar.setAttribute("aria-hidden", "true");
  for (const key of ["wins", "draws", "losses"]) {
    if (!record[key]) continue;
    const segment = createElement("span", "md3ts-" + key);
    segment.style.flexGrow = String(record[key]);
    bar.append(segment);
  }
  row.append(createElement("span", "", "Map win rate"), createElement("strong", "", record.winRate), bar);
  hero.append(row);
}

function teamHeader(source, sidebar) {
  const lineup = /^\/stats\/lineup(?:\/|$)/.test(location.pathname);
  const overview = source.querySelector(':scope > .stats-top-menu a[href^="/stats/teams/"]');
  const path = overview?.getAttribute("href")?.split(/[?#]/)[0] || location.pathname;
  const team = !lineup && path.match(/\/(\d+)(?:\/([^/]+))?\/?$/);
  const contexts = Array.from(sidebar?.querySelectorAll(".context-item") || []);
  const context = contexts.find(item => item.querySelector('img[src*="/teamlogo/"]')) || contexts[0];
  const logo = context?.querySelector("img.context-item-image:not(.night-only)") || context?.querySelector("img");
  const name = context?.querySelector(".context-item-name")?.textContent.trim() || logo?.alt ||
    team?.[2]?.replace(/-/g, " ") || "Team";
  if (team && logo) {
    rememberStatsCrest(team[1], logo, context.querySelector("img.night-only"));
    flushCrests();
  }
  if (team && source.querySelector(".teammate")) applyStatsColor(source, path, logo);
  const hero = createElement("header", "md3ts-hero");
  const identity = createElement("div", "md3ts-identity");
  const mark = createElement("div", "md3ts-mark", name.slice(0, 1).toUpperCase());
  if (logo) {
    const image = logo.cloneNode(false);
    image.className = "md3ts-logo";
    image.alt = "";
    image.addEventListener("error", () => image.remove(), { once: true });
    mark.append(image);
  }
  const copy = createElement("div", "md3ts-copy");
  const section = source.querySelector(".stats-top-menu .selected")?.textContent.trim();
  if (lineup) {
    const detail = source.querySelector(".stats-top-menu .tabs:not(.context-tabs) .selected");
    hero.classList.add("md3ts-lineup");
    copy.append(createElement("span", "md3ts-kicker", detail && section ? "Lineup statistics · " + section : "Lineup statistics"),
      createElement("h1", "", detail?.textContent.trim() || section || "Overview"));
  } else {
    copy.append(createElement("span", "md3ts-kicker", section && section !== "Overview" ? "Team stats · " + section : "Team statistics"),
      createElement("h1", "", name));
  }
  const profile = source.querySelector(':scope > a[href^="/team/"]') ||
    (team && dataAnchor("/team/" + team[1] + (team[2] ? "/" + team[2] : ""), "", "Team profile"));
  if (profile) {
    profile.className = "md3ts-profile";
    copy.append(profile);
  }

  const vs = Array.from(source.querySelectorAll(".stats-filter-chip.active .stats-filter-chip-value"))
    .find(item => /^vs\s/i.test(item.textContent.trim()));
  if (vs) copy.append(createElement("div", "md3ts-opponent", vs.textContent.trim()));
  const selected = createElement("div", "md3ts-selected");
  for (const holder of sidebar?.querySelectorAll(".context-lineup .context-image-holder") || []) {
    const player = holder.querySelector("img");
    const remove = holder.querySelector("a.deselect[href]");
    if (!player || !remove) continue;
    const name = player.title || player.alt || "Player";
    const nick = name.match(/['"](.+)['"]/)?.[1] || name;
    const chip = dataAnchor(remove.getAttribute("href"), "md3ts-remove", nick + " ×");
    chip.title = "Remove " + name + " from lineup filter";
    chip.setAttribute("aria-label", chip.title);
    selected.append(chip);
  }
  if (selected.childElementCount) copy.append(selected);
  if (!lineup) identity.append(mark);
  identity.append(copy);
  hero.append(identity);
  const groups = source.querySelectorAll(":scope > .columns:has(> .col > .large-strong)");
  if (source.classList.contains("stats-team-overview") && groups.length) {
    const metrics = createElement("div", "md3ts-metrics");
    metrics.append(...groups);
    const maps = Array.from(metrics.querySelectorAll(".small-label-below"))
      .find(node => /^maps played$/i.test(node.textContent.trim()));
    const played = maps?.parentElement.querySelector(".large-strong")?.textContent.trim();
    const readout = source.querySelector(".stats-maps-readout");
    if (played && readout) {
      const label = mapScopeLabel(played, readout.textContent);
      if (label !== readout.textContent) readout.textContent = label;
    }
    addRecord(hero, metrics);
    hero.append(metrics);
    hero.classList.add("has-metrics");
  }
  return hero;
}

export function decorateLineups(source) {
  for (const grid of source.querySelectorAll(".grid:has(> .teammate)")) {
    const cards = grid.querySelectorAll(":scope > .teammate:not(.no-height)");
    const heading = grid.previousElementSibling;
    grid.classList.add("md3ts-roster");
    if (heading?.querySelector(".standard-headline")) {
      heading.classList.add("md3ts-heading");
      if (/current lineup/i.test(heading.querySelector(".standard-headline").textContent)) grid.classList.add("is-current");
    }
    for (const card of cards) {
      const info = card.querySelector(".teammate-info");
      const link = info?.querySelector("a.image-and-label[href]");
      setPlayerCountry(link, link?.querySelector("img.flag"));
      const image = card.querySelector(":scope > img");
      if (image && link) {
        const portrait = dataAnchor(link.getAttribute("href"), "md3ts-portrait md3-portrait-backdrop");
        portrait.tabIndex = -1;
        portrait.setAttribute("aria-label", link.textContent.trim());
        image.before(portrait);
        portrait.append(image);
        themePortrait(image);
        if (!grid.classList.contains("is-current")) image.loading = "lazy";
      }
      const context = info?.querySelector('.context-button[href*="lineup="]');
      if (context && link) {
        const add = dataAnchor(context.getAttribute("href"), "md3ts-context", "+");
        add.title = context.textContent.trim() + " · " + link.textContent.trim();
        add.setAttribute("aria-label", add.title);
        card.append(add);
      }
    }
  }
}

// Keep native interactive charts. Show the same data as labeled bars until a canvas is present.
function addChartFallbacks(source) {
  for (const graph of source.querySelectorAll(".graph[data-chartjs-config]")) {
    let data;
    try {
      data = JSON.parse(graph.dataset.chartjsConfig).data;
    } catch {
      continue;
    }
    const entries = data?.datasets?.[0]?.data;
    if (!Array.isArray(entries) || !entries.length || data.datasets.length !== 1) continue;
    const values = entries.map(item => item?.value ?? item);
    if (values.some(value => !Number.isFinite(value) || value < 0)) continue;
    const scale = Math.max(...values, 1);
    const list = createElement("div", "md3ts-breakdown");
    entries.forEach((entry, index) => {
      const row = createElement("div", "md3ts-distribution");
      const track = createElement("div", "md3ts-track");
      const bar = createElement("div", "md3ts-fill");
      bar.style.width = values[index] / scale * 100 + "%";
      track.append(bar);
      row.append(createElement("span", "", entry?.category || data.labels?.[index]), track,
        createElement("strong", "", values[index]));
      list.append(row);
    });
    if (source.classList.contains("stats-team-map") && values.every(value => value === 0)) {
      // A zero-sum doughnut has no drawable segments.
      graph.hidden = true;
      list.prepend(createElement("p", "md3ts-empty", "No rounds won for these filters."));
    }
    graph.after(list);
  }
}

export function rebuildStatsTeamPage() {
  const lineup = /^\/stats\/lineup(?:\/|$)/.test(location.pathname);
  const teamLogos = createStatsTeamLogos(true);
  mountStatsSection("hltv-md3-team-stats-root", lineup ? "Lineup statistics" : "Team statistics", teamHeader, source => {
    for (const tabs of source.querySelectorAll(".stats-top-menu > .tabs")) {
      tabs.style.setProperty("--tab-count", String(tabs.childElementCount));
    }
    const table = source.querySelector(".stats-team-map > table.stats-table");
    if (table && !table.querySelector("tbody tr")) {
      table.createCaption().append(createElement("span", "md3ts-empty", "No matches for these filters."));
    }
    if (source.querySelector('.stats-top-menu a.selected[href^="/stats/teams/lineups/"]') &&
        !source.querySelector(".lineup-container, .stats-table, .empty-state, .no-results")) {
      source.append(createElement("p", "md3ts-empty", "No lineups for these filters."));
    }
    teamLogos(source);
    decorateLineups(source);
    addChartFallbacks(source);
  });
}
