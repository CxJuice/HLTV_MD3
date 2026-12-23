import { createElement } from "../../foundation/element.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { matchIdentity } from "./model.js";
import { nodeText } from "../../foundation/text.js";
import { createTable } from "../../collections/table.js";
function buildMatchStatsTable(sourceTable, ecoAdjusted) {
  const panel = createElement("div", "md3md-stats-panel");
  const teamCell = sourceTable.rows[0]?.cells[0];
  const caption = createElement("div", "md3md-stats-team");
  const logo = sourceImage(teamCell, ".logo", 32);
  if (logo) appendDataImage(caption, logo, "md3md-small-logo", "");
  caption.append(matchIdentity(teamCell, 'a[href*="/team/"]', "md3md-text-link"));
  const scroll = createElement("div", "md3md-table-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", nodeText(teamCell) + " statistics");
  const table = createTable({ className: "md3md-stats-table" });
  const head = createElement("thead");
  const body = createElement("tbody");
  Array.from(sourceTable.rows).forEach((sourceRow, rowIndex) => {
    const row = createElement("tr");
    Array.from(sourceRow.cells).filter((cell) => !(ecoAdjusted ? cell.classList.contains("traditional-data") : cell.classList.contains("eco-adjusted-data"))).forEach((sourceCell, column) => {
      const cell = createElement(rowIndex === 0 ? "th" : column === 0 ? "th" : "td");
      if (rowIndex === 0) cell.scope = "col";
      else if (column === 0) cell.scope = "row";
      if (sourceCell.title) cell.title = sourceCell.title;
      if (column === 0) {
        cell.className = "md3md-stat-player";
        if (rowIndex === 0) cell.textContent = "Player";
        else {
          const flag = sourceImage(sourceCell, ".flag", 20);
          if (flag) appendPlayerFlag(cell, flag, "md3md-flag");
          cell.append(matchIdentity(sourceCell, 'a[href*="/player/"]', "md3md-text-link"));
        }
      } else {
        cell.textContent = nodeText(sourceCell).replace(/Rating\s*(\d)/, "Rating $1");
        if (sourceCell.matches(".won,.ratingPositive")) cell.classList.add("md3md-positive");
        if (sourceCell.matches(".lost,.ratingNegative")) cell.classList.add("md3md-negative");
      }
      row.append(cell);
    });
    (rowIndex === 0 ? head : body).append(row);
  });
  table.append(head, body);
  scroll.append(table);
  panel.append(caption, scroll);
  return panel;
}
export {
  buildMatchStatsTable
};
