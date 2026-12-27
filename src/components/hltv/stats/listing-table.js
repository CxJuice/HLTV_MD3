import { createStatus } from "../../communication/status.js";
import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { createPillAction } from "../../actions/button.js";
import { readStatsRows, compareStatsRows, createStatsRow } from "./listing-rows.js";

const PAGE_SIZE = 40;

export function buildStatsTable(sourceTable) {
  const sourceRows = readStatsRows(sourceTable);
  let visibleLimit = PAGE_SIZE;

  function renderRows() {
    const query = search.value.trim().toLocaleLowerCase();
    const rows = sourceRows.filter(item => !query || item.searchText.includes(query));
    if (sortState.column >= 0) rows.sort((a, b) => compareStatsRows(a, b, sortState));
    body.replaceChildren(...rows.slice(0, visibleLimit).map(row => createStatsRow(row, columns)));
    status.textContent = rows.length ? `Showing ${Math.min(visibleLimit, rows.length)} of ${rows.length} rows` : "No matching rows";
    more.hidden = rows.length <= visibleLimit;
  }

  const dataCard = createCard({ tag: "section", className: "md3sl-card md3sl-data-card", label: void 0 });
  const toolbar = createElement("div", "md3sl-toolbar");
  const searchLabel = createElement("label", "md3sl-search-label", "Search this table");
  const search = createNativeControl({ tag: "input", className: "md3sl-search", label: void 0 });
  search.type = "search";
  search.placeholder = "Search loaded results";
  search.setAttribute("aria-label", "Search loaded statistics");
  searchLabel.append(search);
  toolbar.append(searchLabel);
  const tableWrap = createElement("div", "md3sl-table-wrap");
  const table = createTable({ className: "" });
  table.className = "md3sl-table";
  const head = document.createElement("thead");
  const headRow = document.createElement("tr");
  const sourceHeaders = Array.from(sourceTable.querySelectorAll("thead th"));
  let sortState = { column: -1, direction: 1 };
  const columns = sourceHeaders.map((sourceHeader, columnIndex) => {
    const label = sourceHeader.textContent.replace(/\s+/g, " ").trim();
    const cell = createTableCell({ tag: "th", className: "", label: void 0 });
    cell.scope = "col";
    const sort = createNativeButton({ className: "md3sl-sort", label });
    sort.type = "button";
    sort.addEventListener("click", () => {
      sortState = {
        column: columnIndex,
        direction: sortState.column === columnIndex ? -sortState.direction : 1
      };
      renderRows();
      headRow.querySelectorAll("th").forEach((th) => th.removeAttribute("aria-sort"));
      cell.setAttribute("aria-sort", sortState.direction > 0 ? "ascending" : "descending");
    });
    cell.append(sort);
    headRow.append(cell);
    return label;
  });
  head.append(headRow);
  table.append(head);
  const body = document.createElement("tbody");
  table.append(body);
  tableWrap.append(table);
  dataCard.append(toolbar, tableWrap);
  const status = createStatus({ tag: "p", className: "md3sl-status", kind: "status" });
  const more = createPillAction({ label: "Show more rows", className: "md3sl-more", primary: false, compact: false });
  more.type = "button";
  more.addEventListener("click", event => {
    const first = body.rows.length;
    visibleLimit += PAGE_SIZE;
    renderRows();
    if (event.detail === 0 && body.rows[first]) {
      const row = body.rows[first];
      row.tabIndex = -1;
      row.focus();
    }
  });
  dataCard.append(status, more);
  search.addEventListener("input", () => {
    visibleLimit = PAGE_SIZE;
    renderRows();
  });
  renderRows();
  return dataCard;
}
