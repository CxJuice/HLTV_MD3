import { playerPagination } from "../components/hltv/player-pagination.js";
import { createFilterGroup, createFilterPanel, mountMobileFilters } from '../components/selection/filters.js';
import { readMiniGames } from "../data/mini-games.js";
import { sourceText } from "../data/source.js";
import { createElement } from "../components/foundation/element.js";
import { createCard } from "../components/containment/card.js";
import { setPlayerCountry } from "../components/media/image.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { location } from "../core/navigation.js";
import { dataAnchor } from "../components/navigation/link.js";
import { addStatsAgeFilter } from "../components/hltv/stats/age-filter.js";

import { createActionLink } from "../components/actions/button.js";
import { installPlayerExplorerStyles } from "../components/hltv/player-explorer/styles.js";

// The source has one container for all headers. Give each header its own
// disclosure so the generic filter decorator can bind them independently.
function advancedFilters(source) {
  const filters = createElement("div", "md3pe-filter-source");
  filters.append(createElement("h2", "md3-filter-title", "Advanced filters"));
  for (const header of source.querySelectorAll(".filter-column-header")) {
    const title = header.textContent.trim();
    const content = header.nextElementSibling;
    if (!content || ["Period", "Status", "Team level", "Maps"].includes(title)) continue;
    const group = createFilterGroup({ title, open: header.classList.contains("open") || !!content.querySelector(".selected:not(:first-child)") });
    const body = group.lastElementChild;
    const range = content.querySelector(".filter-age-range");
    const search = content.querySelector("[data-country-search]");
    if (range) {
      body.append(range);
      addStatsAgeFilter(body, group.firstElementChild);
      range.remove();
      body.querySelectorAll("input").forEach(input => input.classList.add("filter-age-input"));
    } else if (search) {
      // Preserve repeated country keys and the server's remove-one links.
      const params = new URLSearchParams(location.search);
      params.delete("offset");
      const input = createNativeControl({ className: "md3pe-search", ariaLabel: title });
      input.type = "search";
      input.placeholder = search.placeholder;
      const matches = createElement("div", "md3pe-matches");
      const selected = params.getAll("country");
      let countries;
      try { countries = JSON.parse(search.dataset.countrySearch).filter(c => !selected.includes(c)); }
      catch { countries = []; }
      input.oninput = () => {
        matches.replaceChildren();
        const term = input.value.trim().toLowerCase();
        if (!term) return;
        for (const country of countries.filter(c => c.toLowerCase().includes(term)).slice(0, 10)) {
          const next = new URLSearchParams(params);
          next.append("country", country);
          matches.append(dataAnchor(location.pathname + "?" + next, "md3-filter-option", country));
        }
      };
      input.onkeydown = e => {
        if (e.key === "Enter" && !e.isComposing) matches.firstElementChild?.click();
      };
      body.append(input, matches, ...content.querySelectorAll(".filter-country"));
    } else {
      const links = content.querySelectorAll("a.sidebar-single-line-item");
      if (links.length) body.append(...links);
      else body.append(...content.children);
    }
    filters.append(group);
  }
  return filters;
}

function rebuildPlayerExplorerPage() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .player-explorer");
  const listSource = source?.querySelector(".player-explorer-list");
  const table = listSource?.querySelector(".explorer-table");
  const quickFilters = source?.querySelector(".explorer-quick-filters");
  const filterSource = columns?.querySelector(".leftCol .sidebar-box");
  if (!columns || !source || !listSource || !table || !quickFilters || !filterSource || document.getElementById("hltv-md3-player-explorer-root")) return;
  const heading = sourceText(source, [".player-explorer-headline", "h1"]) || "Player explorer";
  const introText = sourceText(source, [".player-explorer-intro"]);
  const rows = Array.from(table.querySelectorAll(":scope > .explorer-row"));
  const head = table.querySelector(":scope > .explorer-head");
  if (!head || table.classList.contains("explorer-skeleton")) return;
  const root = createElement("main", "md3pe-root");
  root.id = "hltv-md3-player-explorer-root";
  root.setAttribute("aria-label", heading);
  const quickCard = createFilterPanel({ tag: "section", className: "md3pe-card md3pe-quick-card" });
  const quickHeading = createElement("header", "md3pe-directory-header");
  quickHeading.append(createElement("h2", "md3pe-section-title", "Filters"), createActionLink("/players/explore", "md3pe-reset", "Reset", { compact: true }));
  quickCard.append(quickHeading);
  quickFilters.classList.add("md3pe-quick-filters");
  for (const form of quickFilters.querySelectorAll("form[data-select-navigation]")) {
    const select = form.querySelector("select")?.cloneNode(true);
    if (!select?.querySelector("option[data-link]")) continue;
    select.setAttribute("aria-label", form.previousElementSibling.textContent.trim());
    for (const option of select.options) option.value = option.dataset.link;
    select.onchange = () => {
      if (/^\/players\/explore(?:\?|$)/.test(select.value)) location.assign(select.value);
    };
    form.replaceWith(select);
  }
  quickCard.append(quickFilters);
  const directory = createCard({ tag: "section", className: "md3pe-card md3pe-directory", label: void 0 });
  const directoryHeader = createElement("header", "md3pe-directory-header");
  const directoryTitle = createElement("h1", "md3pe-title", heading);
  if (introText) directoryTitle.title = introText;
  const actions = createElement("div", "md3pe-directory-actions");
  const count = sourceText(listSource, [".pagination-data"]);
  if (count) {
    const previous = listSource.querySelector(".pagination-prev[href]:not(.inactive)");
    const next = listSource.querySelector(".pagination-next[href]:not(.inactive)");
    const pager = playerPagination("Player explorer pages", count, previous, next);
    actions.append(pager);
    listSource.querySelector(".pagination-bottom")?.replaceWith(pager.cloneNode(true));
  }
  directoryHeader.append(directoryTitle, actions);
  directory.append(directoryHeader);
  listSource.classList.remove("standard-box");
  listSource.classList.add("md3pe-list-source");
  head.classList.add("md3pe-head");
  head.setAttribute("aria-label", "Sort player results");
  for (const link of head.querySelectorAll('a.explorer-sort')) {
    const direction = link.classList.contains('explorer-sorted-desc') ? 'descending'
      : link.classList.contains('explorer-sorted-asc') ? 'ascending' : '';
    if (direction) {
      link.setAttribute('aria-current', 'true');
      link.setAttribute('aria-label', link.textContent.trim() + ', sorted ' + direction);
    }
  }
  rows.forEach((row) => {
    const summary = row.querySelector(":scope > summary.explorer-summary");
    if (!summary) return;
    // Keep the original images, links and outcome text. Only the summary
    // changes, so HTMX still owns the details target and its toggle handler.
    const cell = key => {
      const el = summary.querySelector(".explorer-col-" + key) || createElement("div");
      el.className = "md3pe-cell md3pe-" + key;
      return el;
    };
    const player = cell("player");
    const team = cell("team");
    player.querySelector(".explorer-mobile-team")?.remove();
    const status = player.querySelector(".explorer-status");
    const names = player.querySelector(".explorer-names");
    const nick = player.querySelector(".explorer-nick-line");
    const flag = nick?.querySelector(".explorer-flag");
    if (flag) setPlayerCountry(nick, flag);
    if (status && names) {
      if (!team.textContent.trim() && status.classList.contains("explorer-status-free-agent")) team.append(status);
      else names.append(status);
    }
    for (const [selector, cls] of Object.entries({
      ".explorer-picture":"player-image", ".explorer-names":"player-copy", ".explorer-nick-line":"nickname",
      ".explorer-realname":"real-name", ".explorer-status":"status", ".explorer-flag":"flag",
      ".explorer-team-name":"team-name", ".explorer-team-logo":"team-logo"
    })) {
      for (const el of summary.querySelectorAll(selector)) el.classList.replace(selector.slice(1), "md3pe-" + cls);
    }
    if (!team.textContent.trim()) team.append("—");
    const form = cell("form");
    for (const item of form.children) {
      const result = item.textContent.trim();
      const outcome = result === "W" ? "Win" : result === "L" ? "Loss" : "Draw";
      item.className = "md3pe-form-item is-" + outcome.toLowerCase();
      item.setAttribute("aria-label", outcome);
    }
    if (!form.textContent.trim()) form.append("—");
    const faceit = cell("faceit");
    faceit.querySelector("a")?.classList.add("md3pe-faceit-link");
    const age = cell("age"), maps = cell("maps"), rating = cell("rating");
    for (const [el, label] of [[age, "Age"], [maps, "Maps"], [faceit, "FACEIT"], [rating, "Rating 3.0"]]) {
      if (!el.textContent.trim()) el.append("—");
      el.prepend(createElement("small", "md3pe-label", label));
    }
    summary.replaceChildren(player, team, age, maps, form, faceit, rating);
    summary.classList.add("md3pe-summary");
    row.classList.add("md3pe-row");
  });
  if (!rows.length && !table.querySelector(".explorer-empty")) {
    directory.append(createElement("p", "md3pe-muted", "No players match these filters."));
  }
  directory.append(listSource);
  const context = createElement("div", "md3pe-context");
  const filterCard = createFilterPanel({ tag: "section", className: "md3pe-card md3pe-filter-card" });
  filterCard.append(advancedFilters(filterSource));
  if (readMiniGames().has("/game/timeline")) {
    actions.prepend(createActionLink("/game/timeline", "md3pe-game-action", "Play Timeline", { compact: true }));
  }
  const sidebar = createElement("aside", "md3pe-filters");
  sidebar.append(quickCard, filterCard);
  context.append(sidebar, directory);
  root.append(context);
  mountMobileFilters(directory, filterCard, 'players');
  columns.classList.add("md3pe-mounted");
  columns.append(root);
  installPlayerExplorerStyles();
}
export {
  rebuildPlayerExplorerPage
};
