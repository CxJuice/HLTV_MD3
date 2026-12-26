import { placementLabel } from "../placement.js";
import { createSectionLink } from "../../navigation/section-link.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { createPillAction } from "../../actions/button.js";
import { appendDataImage } from "../../media/image.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { nodeText } from "../../foundation/text.js";

const INITIAL_ROWS = 20;

function createHeading(sourceAppearance, tableCard) {
  const heading = createElement("h2", "md3t-section-title");
  const title = sourceText(sourceAppearance, [".multiple-appearances-section-title"]) || "All-time Top 20 appearances";
  heading.append(createSectionLink("#all-players", "md3t-appearance-name", title, tableCard));
  return heading;
}

function createTableHead(table) {
  const sourceHead = table.querySelector("thead");
  const head = createElement("thead");
  const headRow = createElement("tr");
  for (const cell of sourceHead?.querySelectorAll("th") || []) {
    const header = createTableCell({ tag: "th", scope: "col" });
    header.append(placementLabel(nodeText(cell)));
    headRow.append(header);
  }
  if (headRow.childElementCount) head.append(headRow);
  return head;
}

function createRow(rowSource) {
  const cells = Array.from(rowSource.children);
  const row = createElement("tr");
  const playerCell = createTableCell({ tag: "th", className: "md3t-appearance-player", scope: "row" });
  const avatar = sourceImage(cells[0], "img", 42);
  if (avatar) appendDataImage(playerCell, avatar, "md3t-appearance-photo", "");
  const playerLinkSource = cells[0]?.querySelector("a[href]");
  const playerName = sourceText(playerLinkSource, [".text-ellipsis"]) || nodeText(playerLinkSource) || avatar?.alt || "Player";
  const playerHref = safeProfileHref(playerLinkSource?.getAttribute("href"));
  playerCell.append(playerHref ? dataAnchor(playerHref, "md3t-appearance-name", playerName) : createElement("span", "md3t-appearance-name", playerName));
  row.append(playerCell);
  cells.slice(1).forEach((cell, index) => {
    const value = nodeText(cell);
    const dataCell = createTableCell({ tag: "td", className: index === cells.length - 2 ? "is-total" : "", label: value });
    row.append(dataCell);
  });
  return row;
}

function createExpansionButton(body, sourceRows) {
  const label = "Show all " + sourceRows.length + " players";
  const showMore = createPillAction({ label, className: "md3t-show-more", primary: false, compact: false });
  showMore.type = "button";
  showMore.setAttribute("aria-expanded", "false");
  let extraRows;
  showMore.addEventListener("click", () => {
    const expand = body.childElementCount === INITIAL_ROWS;
    if (expand) {
      extraRows ??= sourceRows.slice(INITIAL_ROWS).map(createRow);
      body.append(...extraRows);
    } else {
      for (const row of extraRows) row.remove();
    }
    showMore.textContent = expand ? "Show the first " + INITIAL_ROWS : label;
    showMore.setAttribute("aria-expanded", String(expand));
  });
  return showMore;
}

export function createAppearances(sourceAppearance, table, sourceRows) {
  const tableCard = createCard({ tag: "section", className: "md3t-card md3t-appearances-card" });
  tableCard.append(createHeading(sourceAppearance, tableCard));
  const scroll = createElement("div", "md3t-table-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "All-time Top 20 appearances table. Scroll horizontally to view every column.");
  const rebuiltTable = createTable({ className: "md3t-appearance-table" });
  const body = createElement("tbody");
  body.append(...sourceRows.slice(0, INITIAL_ROWS).map(createRow));
  rebuiltTable.append(createTableHead(table), body);
  scroll.append(rebuiltTable);
  tableCard.append(scroll);
  if (sourceRows.length > INITIAL_ROWS) tableCard.append(createExpansionButton(body, sourceRows));
  return tableCard;
}
