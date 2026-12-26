import { createMaterialSegmentedButton, createMaterialSegmentedSet } from "../../selection/segmented-button.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceText } from "../../../data/source.js";
import { createCard } from "../../containment/card.js";
import { createTable, createTableCell } from "../../collections/table.js";

function copyCellNode(target, node) {
  if (node.nodeType === Node.TEXT_NODE) {
    const text = node.nodeValue.replace(/\s+/g, " ");
    if (text.trim()) target.append(document.createTextNode(text));
    return;
  }
  if (!(node instanceof Element)) return;
  if (node.matches("a[href]")) {
    const link = dataAnchor(node.getAttribute("href"), "md3wd-table-link");
    const label = node.textContent.replace(/\s+/g, " ").trim() || Array.from(node.querySelectorAll("img")).map((image) => image.alt.trim()).find(Boolean) || node.getAttribute("title") || "Open related page";
    link.textContent = label;
    target.append(link);
    return;
  }
  if (node.matches("img, svg, .stats-table-padding-buttons")) return;
  Array.from(node.childNodes).forEach((child) => copyCellNode(target, child));
}

function buildTableCard(tableSource, heading, cardClass, countLabel) {
  const section = createCard({ tag: "section", className: "md3wd-card " + (cardClass || ""), label: void 0 });
  const cardHeader = createElement("header", "md3wd-card-header");
  cardHeader.append(createElement("h2", "md3wd-card-title", heading));
  const sourceRows = Array.from(tableSource.querySelectorAll("tbody tr"));
  const unit = sourceRows.length === 1 ? (countLabel === "matches" ? "match" : "event") : countLabel;
  cardHeader.append(createElement("span", "md3wd-count", `${sourceRows.length} ${unit}`));
  const scroller = createElement("div", "md3wd-table-scroll");
  scroller.tabIndex = 0;
  scroller.setAttribute("role", "region");
  scroller.setAttribute("aria-label", heading + " table; scroll horizontally for more columns");
  const table = createTable({ className: "md3wd-table", label: heading });
  table.setAttribute("data-density", "comfortable");
  const head = document.createElement("thead");
  const headerRow = document.createElement("tr");
  const labels = Array.from(tableSource.querySelectorAll("thead th"), th => th.textContent.replace(/\s+/g, " ").trim());
  const columns = labels.map(label => label === "#" ? "place" : label.toLowerCase());
  if (columns.join() === "place,event,lineup,relevance") table.classList.add("md3wd-event-table");
  labels.forEach((label, index) => {
    const cell = createTableCell({ tag: "th", label, scope: "col" });
    if (columns[index]) cell.dataset.column = columns[index];
    if (columns[index] === "place") cell.setAttribute("aria-label", "Placement");
    headerRow.append(cell);
  });
  head.append(headerRow);
  const body = document.createElement("tbody");
  sourceRows.forEach((sourceRow) => {
    const row = document.createElement("tr");
    Array.from(sourceRow.cells).forEach((sourceCell, index) => {
      const cell = createTableCell({ tag: "td", className: "", label: void 0 });
      const column = columns[index];
      if (column) cell.dataset.column = column;
      const cellContent = createElement("span", "md3wd-cell-content");
      Array.from(sourceCell.childNodes).forEach((child) => copyCellNode(cellContent, child));
      const value = cellContent.textContent.trim();
      if (column === "place" && /^(1st|2nd|3rd)$/.test(value)) cellContent.dataset.place = value;
      if (column === "relevance" && /^\d+(?:\.\d+)?\s*%$/.test(value)) {
        const meter = createElement("span", "md3wd-meter");
        meter.setAttribute("aria-hidden", "true");
        meter.style.setProperty("--relevance", Math.min(100, Number.parseFloat(value)) + "%");
        cellContent.prepend(meter);
      }
      if (cellContent.childNodes.length) cell.append(cellContent);
      row.append(cell);
    });
    body.append(row);
  });
  table.append(head, body);
  scroller.append(table);
  section.append(cardHeader, scroller);
  return { section, table };
}

function attachDensityControl(formCard, sourceDensityButtons) {
  const densityGroup = createMaterialSegmentedSet({ className: "md3wd-density-group", ariaLabel: "Match table density" });
  const densityOptions = [
    { key: "compact", className: "stats-table-small-padding", label: "Compact" },
    { key: "comfortable", className: "stats-table-medium-padding", label: "Comfortable" },
    { key: "spacious", className: "stats-table-large-padding", label: "Spacious" }
  ];
  const activeDensity = densityOptions.find(option => sourceDensityButtons?.querySelector("." + option.className + ".active"));
  formCard.table.dataset.density = activeDensity?.key || "comfortable";
  densityOptions.forEach((option) => {
    const sourceButton = sourceDensityButtons?.querySelector("." + option.className);
    const button = createMaterialSegmentedButton({ className: "md3wd-density-button", label: option.label, selected: option.key === formCard.table.dataset.density });
    button.dataset.density = option.key;
    button.addEventListener("click", () => {
      sourceButton?.click();
      formCard.table.dataset.density = option.key;
      for (const choice of densityGroup.children) choice.selected = choice === button;
    });
    densityGroup.append(button);
  });
  formCard.section.querySelector(".md3wd-card-header").append(densityGroup);
}

export function appendWorldRankingTables(content, sourceHeadings, sourceTables) {
  const rankingCard = buildTableCard(sourceTables[0], "Ranking calculation inputs", "md3wd-ranking-card", "events");
  content.append(rankingCard.section);
  const formHeading = sourceText(sourceHeadings[1], ["span"]) || "Matches included in Form subranking";
  const formCard = buildTableCard(sourceTables[1], formHeading, "md3wd-form-card", "matches");
  const sourceDensityButtons = sourceHeadings[1]?.querySelector(".stats-table-padding-buttons");
  attachDensityControl(formCard, sourceDensityButtons);
  content.append(formCard.section);
  const lanHeading = sourceHeadings[2]?.textContent.trim() || "Events included in Recent LANs subranking";
  const lanCard = buildTableCard(sourceTables[2], lanHeading, "md3wd-lan-card", "events");
  content.append(lanCard.section);
}
