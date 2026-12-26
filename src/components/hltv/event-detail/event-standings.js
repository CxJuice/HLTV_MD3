import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { createPillAction } from "../../actions/button.js";
import { renderEventDataNode } from "./event-data-node.js";
import { PageMutationObserver, pageFrame } from "../../../core/resources.js";
import { createEventHeader } from "./event-section.js";

function createMatchCard(matchSource) {
  const card = dataAnchor(matchSource.getAttribute("href"), "md3ed-group-match");
  const dateSource = matchSource.querySelector(".group-left [data-unix]");
  const date = createElement("time", "md3ed-group-match-date", sourceText(matchSource, [".group-left"]));
  if (dateSource?.getAttribute("data-unix")) {
    const timestamp = Number(dateSource.getAttribute("data-unix"));
    if (Number.isFinite(timestamp) && timestamp > 0) date.dateTime = new Date(timestamp).toISOString();
  }
  const sides = createElement("span", "md3ed-group-match-sides");
  const teamSources = Array.from(matchSource.querySelectorAll(".group-team.team-1, .group-team.team-2")).slice(0, 2);
  teamSources.forEach((teamSource, index) => {
    const team = createElement("span", "md3ed-group-match-team");
    const image = sourceImage(teamSource, ".group-team-logo:not(.night-only), .group-team-logo", 32);
    if (image) appendDataImage(team, image, "md3ed-group-match-logo", "");
    team.append(createElement("span", "md3ed-group-match-name", teamSource.querySelector(".text-ellipsis")?.textContent.replace(/\s+/g, " ").trim() || image?.alt || "Team"));
    if (index === 1) team.classList.add("is-second");
    sides.append(team);
  });
  const scoreLeft = sourceText(matchSource, [".score-left"]);
  const scoreRight = sourceText(matchSource, [".score-right"]);
  const score = createElement("strong", "md3ed-group-match-score", scoreLeft || scoreRight ? `${scoreLeft || "0"} – ${scoreRight || "0"}` : "vs");
  const series = sourceText(matchSource, [".group-right"]);
  const metadata = createElement("span", "md3ed-group-match-meta");
  if (series) metadata.append(createElement("span", "md3ed-group-match-series", series));
  card.append(date, sides, score);
  if (metadata.childElementCount) card.append(metadata);
  return card;
}

const columns = ["Team", "M", "RW", "RL", "RD", "Record", "Matches"];

function setExpanded(button, expanded, label) {
  button.setAttribute("aria-expanded", String(expanded));
  button.textContent = label;
}

// Individual buttons and the section action share the same lazy history.
// A native redraw discards these bindings together with the old table.
function addHistory(tbody, actionCell, matchSources, id, histories, syncToggle) {
  if (!matchSources.length) {
    actionCell.append(createElement("span", "md3ed-group-no-matches", "—"));
    return;
  }
  const detailRow = createElement("tr", "md3ed-group-detail-row");
  detailRow.hidden = true;
  const detailCell = createTableCell({ tag: "td" });
  detailCell.colSpan = columns.length;
  const details = createElement("div", "md3ed-group-match-list");
  details.id = id;
  detailCell.append(details);
  detailRow.append(detailCell);
  tbody.append(detailRow);

  const label = "Matches (" + matchSources.length + ")";
  const button = createPillAction({ label, className: "md3ed-group-row-toggle", primary: false, compact: true });
  button.type = "button";
  button.dataset.matchCount = String(matchSources.length);
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", details.id);
  function show(expanded) {
    if (expanded && matchSources) {
      details.append(...matchSources.map(createMatchCard));
      matchSources = null;
    }
    detailRow.hidden = !expanded;
    setExpanded(button, expanded, expanded ? "Hide matches" : label);
  }
  histories.push({ row: detailRow, show });
  button.addEventListener("click", () => {
    show(detailRow.hidden);
    syncToggle();
  });
  actionCell.append(button);
}

function renderStandings(table, swissRows, tableIndex, histories, syncToggle) {
  const thead = createElement("thead", "");
  const headerRow = createElement("tr", "");
  columns.forEach((label) => {
    const cell = createTableCell({ tag: "th", className: "md3ed-group-cell", label });
    cell.scope = "col";
    headerRow.append(cell);
  });
  thead.append(headerRow);
  const tbody = createElement("tbody", "");
  swissRows.forEach((sourceRow, rowIndex) => {
    const sourceTop = sourceRow.querySelector(".top-row");
    const teamSource = sourceTop?.querySelector(".group-name .team");
    const teamLink = teamSource?.querySelector('a[href*="/team/"]');
    const row = createElement("tr", "md3ed-group-team-row" + (rowIndex % 2 ? " is-alt" : ""));
    const teamCell = createTableCell({ tag: "th", className: "md3ed-group-cell md3ed-group-team-cell", label: void 0 });
    teamCell.scope = "row";
    const teamIdentity = teamLink ? dataAnchor(teamLink.getAttribute("href"), "md3ed-group-team") : createElement("span", "md3ed-group-team");
    const rank = sourceText(teamSource, [".vrs-rank"]);
    if (rank) teamIdentity.append(createElement("span", "md3ed-group-rank", rank));
    const logo = sourceImage(teamSource, ".logo:not(.night-only), .logo", 48);
    if (logo) appendDataImage(teamIdentity, logo, "md3ed-group-team-logo", "");
    teamIdentity.append(createElement("span", "md3ed-group-team-name", teamLink?.textContent.trim() || sourceText(teamSource, [".text-ellipsis"]) || "Team"));
    teamCell.append(teamIdentity);
    row.append(teamCell);
    [".cell-width-m", ".cell-width-rw", ".cell-width-rl", ".cell-width-rd", ".cell-width-record"].forEach((selector) => {
      const value = sourceText(sourceTop, [selector]);
      row.append(createTableCell({ tag: "td", className: "md3ed-group-cell md3ed-group-number", label: value || "—" }));
    });
    const matchSources = Array.from(sourceRow.querySelectorAll('.bottom-row-container a.bottom-row[href*="/matches/"]'));
    const actionCell = createTableCell({ tag: "td", className: "md3ed-group-cell md3ed-group-action-cell", label: void 0 });
    row.append(actionCell);
    tbody.append(row);
    const prefix = tableIndex ? tableIndex + "-" : "";
    const id = "hltv-md3-group-matches-" + prefix + (rowIndex + 1);
    addHistory(tbody, actionCell, matchSources, id, histories, syncToggle);
  });
  table.append(thead, tbody);
}

function copyGroupTable(table, sourceRows) {
  sourceRows.forEach((sourceRow, rowIndex) => {
    const row = createElement("tr", "");
    Array.from(sourceRow.querySelectorAll(":scope > th, :scope > td")).forEach((sourceCell, cellIndex) => {
      const isHeader = sourceCell.tagName === "TH" || rowIndex === 0;
      const cell = createElement(isHeader || rowIndex > 0 && cellIndex === 0 ? "th" : "td", "md3ed-group-cell");
      if (isHeader) cell.scope = "col";
      else if (cell.tagName === "TH") cell.scope = "row";
      Array.from(sourceCell.childNodes).forEach((child) => {
        const rendered = renderEventDataNode(child);
        if (rendered) cell.append(rendered);
      });
      row.append(cell);
    });
    if (row.childElementCount) table.append(row);
  });
}

export function buildGroupStandings(groupPlaySource) {
  if (!groupPlaySource?.querySelector(".group-details-class-id table")) return null;
  const section = createCard({ className: "md3ed-card md3ed-group-play-card" });
  const header = createEventHeader("Group standings");
  const tableHost = createElement("div", "md3ed-group-table-host");
  tableHost.id = "hltv-md3-group-standings";
  const toggle = createPillAction({ label: "Expand match histories", className: "md3ed-card-action md3ed-group-play-toggle", primary: false, compact: true });
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", tableHost.id);
  const histories = [];
  function syncToggle() {
    const allOpen = histories.length > 0 && histories.every(entry => !entry.row.hidden);
    setExpanded(toggle, allOpen, allOpen ? "Collapse match histories" : "Expand match histories");
  }
  toggle.addEventListener("click", () => {
    const expand = histories.some(entry => entry.row.hidden);
    for (const entry of histories) entry.show(expand);
    syncToggle();
  });
  header.querySelector(".md3-card-header-actions").append(toggle);
  section.append(header, tableHost);

  function render() {
    histories.length = 0;
    const fragment = document.createDocumentFragment();
    groupPlaySource.querySelectorAll(".group-details-class-id table").forEach((sourceTable, index) => {
      const sourceRows = Array.from(sourceTable.querySelectorAll("tr"));
      const swissRows = sourceRows.filter((row) => row.querySelector(".top-row"));
      const table = createTable({ className: "md3ed-content-table md3ed-group-table" });
      if (swissRows.length) renderStandings(table, swissRows, index, histories, syncToggle);
      else copyGroupTable(table, sourceRows);
      if (!table.childElementCount) return;
      const scroll = createElement("div", "md3ed-group-table-scroll");
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", "Group standings");
      scroll.tabIndex = 0;
      scroll.append(table);
      fragment.append(scroll);
    });
    tableHost.replaceChildren(fragment);
    syncToggle();
  }
  render();
  let groupPlayRenderPending = false;
  const groupPlayObserver = new PageMutationObserver(() => {
    if (groupPlayRenderPending) return;
    groupPlayRenderPending = true;
    pageFrame(() => {
      groupPlayRenderPending = false;
      if (!tableHost.isConnected) {
        groupPlayObserver.disconnect();
        return;
      }
      render();
    });
  });
  for (const group of groupPlaySource.querySelectorAll(".group-details-class-id")) {
    groupPlayObserver.observe(group, { subtree: true, childList: true, characterData: true });
  }
  return section;
}
