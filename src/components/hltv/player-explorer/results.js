import { createElement } from "../../foundation/element.js";
import { createActionLink } from "../../actions/button.js";
import { createCard } from "../../containment/card.js";
import { playerPagination } from "../player-pagination.js";
import { setPlayerCountry } from "../../media/player-country.js";
import { readMiniGames } from "../../../data/mini-games.js";
import { sourceText } from "../../../data/source.js";

// Only adapt summary cells. The native details node and its HTMX target
// must survive so expanding a player can still fetch recent matches.
const summaryClasses = Object.entries({
  "picture": "player-image",
  "names": "player-copy",
  "nick-line": "nickname",
  "realname": "real-name",
  "status": "status",
  "flag": "flag",
  "team-name": "team-name",
  "team-logo": "team-logo"
});

function preparePlayerRow(row) {
  const summary = row.querySelector(":scope > summary.explorer-summary");
  if (!summary) return;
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
  for (const [name, replacement] of summaryClasses) {
    const from = "explorer-" + name;
    for (const el of summary.querySelectorAll("." + from)) {
      el.classList.replace(from, "md3pe-" + replacement);
    }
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
}

function prepareSortHeader(head) {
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
}

export function buildPlayerDirectory({ source, list, table, head, heading }) {
  const directory = createCard({ className: "md3pe-card md3pe-directory" });
  const directoryHeader = createElement("header", "md3pe-directory-header");
  const directoryTitle = createElement("h1", "md3pe-title", heading);
  const introText = sourceText(source, [".player-explorer-intro"]);
  if (introText) directoryTitle.title = introText;
  const actions = createElement("div", "md3pe-directory-actions");
  const count = sourceText(list, [".pagination-data"]);
  if (count) {
    const previous = list.querySelector(".pagination-prev[href]:not(.inactive)");
    const next = list.querySelector(".pagination-next[href]:not(.inactive)");
    const pager = playerPagination("Player explorer pages", count, previous, next);
    actions.append(pager);
    list.querySelector(".pagination-bottom")?.replaceWith(pager.cloneNode(true));
  }
  if (readMiniGames().has("/game/timeline")) {
    actions.prepend(createActionLink("/game/timeline", "md3pe-game-action", "Play Timeline", { compact: true }));
  }
  directoryHeader.append(directoryTitle, actions);
  directory.append(directoryHeader);
  list.classList.remove("standard-box");
  list.classList.add("md3pe-list-source");
  prepareSortHeader(head);
  const rows = table.querySelectorAll(":scope > .explorer-row");
  rows.forEach(preparePlayerRow);
  if (!rows.length && !table.querySelector(".explorer-empty")) {
    directory.append(createElement("p", "md3pe-muted", "No players match these filters."));
  }
  directory.append(list);
  return directory;
}
