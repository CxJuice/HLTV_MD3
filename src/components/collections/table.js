import { component, createElement } from "../foundation/element.js";
function createTable({ className = "", label, caption } = {}) {
  const table = component(createElement("table", className), "data-table");
  if (label) table.setAttribute("aria-label", label);
  if (caption) table.append(createElement("caption", "", caption));
  return table;
}
function createTableCell({ tag = "td", className = "", label, scope } = {}) {
  const cell = createElement(tag, className, label);
  if (scope) cell.scope = scope;
  return cell;
}
export {
  createTable,
  createTableCell
};
