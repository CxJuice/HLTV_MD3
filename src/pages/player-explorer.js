import { playerPagination } from "../components/hltv/player-pagination.js";
import { createFilterPanel, mountMobileFilters } from '../components/selection/filters.js';
import { readMiniGames } from "../data/mini-games.js";
import { sourceText, sourceImage } from "../data/source.js";
import { createElement } from "../components/foundation/element.js";
import { createCard } from "../components/containment/card.js";
import { appendDataImage, appendPlayerFlag } from "../components/media/image.js";
import { dataAnchor } from "../components/navigation/link.js";

import { createActionLink } from "../components/actions/button.js";
import { installPlayerExplorerStyles } from "../components/hltv/player-explorer/styles.js";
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
    actions.append(playerPagination("Player explorer pages", count, previous, next));
  }
  directoryHeader.append(directoryTitle, actions);
  directory.append(directoryHeader);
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
    const playerSource = summary.querySelector(".explorer-player");
    const teamSource = summary.querySelector(".explorer-team");
    const faceitSource = summary.querySelector(".explorer-faceit");
    const formSource = summary.querySelector(".explorer-form");
    const imageData = sourceImage(playerSource, ".explorer-picture", 80);
    const nickname = sourceText(playerSource, [".explorer-nick-line"]) || imageData?.alt?.match(/'([^']+)'/)?.[1] || imageData?.alt?.split(/\s+/)[0] || "Player";
    const realName = sourceText(playerSource, [".explorer-realname"]);
    const status = sourceText(playerSource, [".explorer-status"]);
    const teamImage = sourceImage(teamSource, ".explorer-team-logo", 48);
    const teamName = sourceText(teamSource, [".explorer-team-name"]) || teamImage?.alt || "";
    const identity = createElement("div", "md3pe-cell md3pe-player");
    const portrait = createElement("span", "md3pe-player-portrait");
    if (imageData) appendDataImage(portrait, imageData, "md3pe-player-image", imageData.alt || nickname);
    else portrait.setAttribute("aria-hidden", "true");
    const playerCopy = createElement("span", "md3pe-player-copy");
    const nick = createElement("strong", "md3pe-nickname", nickname);
    const flag = sourceImage(playerSource, ".explorer-flag", 30);
    if (flag) {
      const image = appendPlayerFlag(nick, flag, "md3pe-flag");
      if (image) nick.prepend(image);
    }
    playerCopy.append(nick);
    if (realName) playerCopy.append(createElement("span", "md3pe-real-name", realName));
    if (status && status !== teamName && (teamName || status !== "Free agent")) playerCopy.append(createElement("span", "md3pe-status", status));
    identity.append(portrait, playerCopy);
    const team = createElement("div", "md3pe-cell md3pe-team");
    if (teamImage) appendDataImage(team, teamImage, "md3pe-team-logo", teamName || teamImage.alt);
    team.append(createElement("span", "md3pe-team-name", teamName || (status === "Free agent" ? "Free agent" : "No team")));
    const makeValue = (selector, className, fallback = "—") => {
      const value = sourceText(summary, [selector]);
      const cell = createElement("span", "md3pe-cell " + className, value || fallback);
      return cell;
    };
    const age = makeValue(".explorer-col-age", "md3pe-age");
    const maps = makeValue(".explorer-col-maps", "md3pe-maps");
    const form = createElement("span", "md3pe-cell md3pe-form");
    const formItems = Array.from(formSource?.querySelectorAll(".explorer-outcome") || []);
    if (formItems.length) {
      formItems.forEach((item) => {
        const outcome = createElement("span", "md3pe-form-item", item.textContent.trim());
        if (item.classList.contains("explorer-outcome-win")) outcome.classList.add("is-win");
        else if (item.classList.contains("explorer-outcome-loss")) outcome.classList.add("is-loss");
        else outcome.classList.add("is-draw");
        outcome.setAttribute("aria-label", item.textContent.trim() === "W" ? "Win" : item.textContent.trim() === "L" ? "Loss" : "Draw");
        form.append(outcome);
      });
    } else form.append(createElement("span", "md3pe-muted", "—"));
    const faceit = createElement("span", "md3pe-cell md3pe-faceit");
    const faceitLink = faceitSource?.querySelector("a[href]");
    const faceitValue = sourceText(faceitSource, ["a", ".explorer-col-faceit"]) || "—";
    if (faceitLink) {
      const link = dataAnchor(faceitLink.getAttribute("href"), "md3pe-faceit-link", faceitValue);
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      if (faceitLink.title) link.title = faceitLink.title;
      faceit.append(link);
    } else faceit.append(createElement("span", "md3pe-muted", faceitValue));
    const rating = makeValue(".explorer-col-rating", "md3pe-rating");
    rating.setAttribute("aria-label", "Rating 3.0");
    summary.classList.add("md3pe-summary");
    summary.replaceChildren(identity, team, age, maps, form, faceit, rating);
    row.classList.add("md3pe-row");
  });
  if (!rows.length && !listSource.textContent.replace(head.textContent, "").trim()) {
    directory.append(createElement("p", "md3pe-muted", "No players match these filters."));
  }
  directory.append(listSource);
  const context = createElement("div", "md3pe-context");
  const filterCard = createFilterPanel({ tag: "section", className: "md3pe-card md3pe-filter-card" });
  filterSource.classList.add("md3pe-filter-source");
  const duplicateQuickFilters = /* @__PURE__ */ new Set(["period", "status", "team level", "maps"]);
  Array.from(filterSource.querySelectorAll(".filter-column-con > .filter-column-header")).forEach((filterHeading) => {
    const label = filterHeading.textContent.replace(/\s+/g, " ").trim().toLocaleLowerCase();
    if (!duplicateQuickFilters.has(label)) return;
    filterHeading.nextElementSibling?.remove();
    filterHeading.remove();
  });
  const filterTitle = filterSource.querySelector(".sidebar-headline");
  if (filterTitle) filterTitle.textContent = "Advanced filters";
  filterSource.querySelectorAll('.filter-age-input').forEach((input, index) => {
    if (input.labels?.length || input.hasAttribute('aria-label') || input.hasAttribute('aria-labelledby')) return;
    const label = input.parentElement?.querySelector(':scope > .text-ellipsis');
    if (!label?.textContent.trim()) return;
    label.id ||= `md3pe-age-label-${index}`;
    input.setAttribute('aria-labelledby', label.id);
  });
  filterCard.append(filterSource);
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
