import { createElement } from "../foundation/element.js";
import { readDisclosureStates } from "../state/disclosures.js";
import { isEventMatchesRoute, isEventOverviewRoute, pageBuilderRootId, statsTabPath } from "../../core/routes.js";

// Describe the destination without waiting for its data or copying the outgoing DOM.
function group(kind, ...items) {
  const box = createElement("div", "sk-" + kind);
  box.append(...items);
  return box;
}
const repeat = (n, item) => Array.from({ length: n }, (_, i) => item(i));
function block(width, height = 12) {
  const rect = createElement("span", "sk-block");
  rect.style.width = typeof width === "number" ? width + "px" : width;
  rect.style.height = height + "px";
  return rect;
}
const heading = () => block(112, 18);
const chips = () => group("row", ...[78, 104, 74, 124].map(w => block(w, 32)));
function ranks(rows) {
  return group("box", heading(), ...repeat(rows, i =>
    group("rank", block(32, 32), block(i % 2 ? "21%" : "28%"), block(48), block(32))));
}
function tools(root, content, states) {
  const toggle = root.querySelector(".md3ts-toggle");
  const open = toggle && !toggle.hidden ? toggle.getAttribute("aria-expanded") === "true"
    : states[JSON.stringify(["stats-index", "md3ts-toggle"])];
  const box = group("box");
  box.classList.add("sk-tools");
  if (open) {
    box.append(group("row", block(64), block(86)), group("row", block("46%", 46), block("46%", 46), block(80, 46)), block(76), chips());
    const height = root.querySelector(".md3ts-tools")?.offsetHeight;
    if (height) box.style.minHeight = (toggle.offsetHeight + height) + "px";
  }
  content.append(box);
}
function table(content, widths) {
  const grid = group("table");
  grid.style.gridTemplateColumns = widths.map(w => "minmax(0," + w + "fr)").join(" ");
  for (let i = 0; i < 10; i++) {
    for (const [column, width] of widths.entries()) {
      const cell = group("cell");
      if (i && width >= 14 && column < 2) cell.append(block(18, 18));
      cell.append(block(i % 2 ? "46%" : "58%", i ? 10 : 12));
      grid.append(cell);
    }
  }
  const header = group("row", heading(), block(220, 38), block(92, 38));
  header.firstChild.style.marginInlineEnd = "auto";
  content.append(header, grid);
}

const columns = {
  "/stats/players": [18, 17, 8, 8, 14, 12, 13, 10],
  "/stats/teams": [37, 15, 21, 15, 12],
  "/stats/teams/ftu": [36, 19, 30, 15],
  "/stats/teams/pistols": [6, 25, 16, 17, 18, 18],
  "/stats/matches": [12, 31, 31, 14, 12],
  "/stats/events": [48, 18, 16, 18],
  "/stats/aces": [19, 12, 19, 10, 10, 10, 10, 10],
  "/stats/events/clutches": [13, 12, 12, 12, 11, 10, 10, 10, 10]
};
function stats(content, row, path, section) {
  const root = row.closest("[data-hltv-md3-route]") || row.ownerDocument;
  if (row.matches(".md3-event-tab-nav")) content.append(group("row", heading(), ...repeat(10, () => block(56, 30))));
  if (section === "/stats/players/compare") {
    const player = () => group("row", block(60, 60), block("54%", 40));
    content.append(group("pair", group("box", player()), group("box", player())));
    return;
  }
  const players = section === "/stats/players";
  const teams = section === "/stats/teams";
  if ((players || teams) && !row.matches(".md3sl-categories")) {
    content.append(group("tabs", ...repeat(players ? 8 : 3, () => block(60))));
  }
  if (section === "/stats/events/clutches" && !row.closest(".stats-top-menu")) content.append(chips());
  const states = readDisclosureStates();
  tools(root, content, states);
  const filters = group("box", block(88), chips());
  filters.style.minHeight = "100px";
  if (players || teams || section === "/stats" || section === "/stats/leaderboards") {
    filters.append(block(76));
    const id = pageBuilderRootId(path);
    const advanced = id === root.id ? root.querySelector(".md3ts-advanced[open]")
      : states[JSON.stringify([id, "details|md3ts-advanced|Advanced filters"])];
    filters.style.minHeight = advanced ? "195px" : "139px";
    if (advanced) filters.append(group("row", ...repeat(7, i => block(78 + i % 3 * 12, 32))));
  }
  content.append(filters);
  if (section === "/stats") content.append(group("pair", ranks(7), ranks(7)));
  else if (section === "/stats/leaderboards") content.append(group("leaders", ...repeat(8, () => ranks(5))));
  else if (section === "/stats/maps") {
    content.append(heading(), group("maps", ...repeat(7, () => block("100%", 102))), heading(), block("100%", 300));
  } else {
    const widths = columns[path] || (players ? [19, 8, ...Array(8).fill(9)] : columns[section]);
    if (widths) table(content, widths);
  }
}

function fixtures(content, results) {
  const days = group("days");
  for (let i = 0; i < 2; i++) {
    const card = group("box", heading());
    for (let j = 0; j < (results ? 5 : 3); j++) {
      card.append(results
        ? group("fixture", block("22%"), block(54, 32), block("22%"), block("18%"), block("5%"))
        : group("fixture", block(56, 30), block("25%", 22), block("29%"), block(24, 24)));
    }
    days.append(card);
  }
  content.append(block(results ? 96 : 340, 26), results
    ? group("results", group("box", heading(), ...repeat(7, () => block("100%", 44))), days)
    : days);
}

export function panelSkeleton(row, path) {
  const content = group("content");
  content.setAttribute("aria-hidden", "true");
  const section = statsTabPath(path);
  if (section) stats(content, row, path, section);
  else if (isEventMatchesRoute(path)) fixtures(content, false);
  else if (/^\/results\/?$/.test(path)) fixtures(content, true);
  else if (isEventOverviewRoute(path)) {
    const game = () => group("box", ...repeat(2, () => group("row", block(26, 26), block("42%"), block("12%"))));
    content.append(group("box", group("row", ...repeat(4, () => block("24%", 38)))),
      group("overview", group("box", heading(), block(200),
        group("pair", group("days", game(), game()), game())), ranks(6)));
  } else if (/^\/(gallery|galleries|news)\b/.test(path)) {
    content.append(group("photos", ...repeat(8, () => group("photo", block("100%", 190), block("88%"), block("56%")))));
  } else {
    content.append(heading(), ranks(8));
  }
  return content;
}
