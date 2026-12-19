import { createElement } from "../../foundation/element.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { formatNumber } from "../../../data/format.js";
function resultChartTable(labels, series) {
  const scroll = createElement("div", "md3ms-table-scroll md3c-data-table");
  const table = createTable({ className: "" });
  const head = createElement("thead");
  const tr = createElement("tr");
  ["Item", ...series.map((item) => item.name)].forEach((text) => tr.append(createTableCell({ tag: "th", className: "", label: text })));
  head.append(tr);
  const body = createElement("tbody");
  labels.forEach((label, index) => {
    const row = createElement("tr");
    row.append(createTableCell({ tag: "th", className: "", label }));
    series.forEach((item) => row.append(createTableCell({ tag: "td", className: "", label: item.points[index]?.display ?? formatNumber(item.points[index]?.value ?? 0, item.format) })));
    body.append(row);
  });
  table.append(head, body);
  scroll.append(table);
  return scroll;
}
export {
  resultChartTable
};
