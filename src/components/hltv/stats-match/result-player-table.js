import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { nodeText } from "../../foundation/text.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage, setPlayerCountry } from "../../media/image.js";
import { createButton } from "../../actions/button.js";
function buildResultPlayerTable(native, eco) {
  const wrap = createElement("div", "md3ms-table-scroll");
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "region");
  const name = sourceText(native, [".st-teamname"]);
  wrap.setAttribute("aria-label", name + " player statistics");
  const table = createTable({ className: "" });
  table.append(createElement("caption", "", name));
  const head = createElement("thead");
  const header = createElement("tr");
  const columns = Array.from(native.querySelectorAll("thead th")).filter((cell) => {
    if (cell.classList.contains("smartphone-only")) return false;
    if (cell.classList.contains("eco-adjusted-data")) return eco;
    if (cell.classList.contains("traditional-data")) return !eco;
    return true;
  });
  const body = createElement("tbody");
  const rows = Array.from(native.querySelectorAll("tbody tr"));
  const renderedRows = [];
  const indices = columns.map((cell) => Array.from(cell.parentElement.children).indexOf(cell));
  rows.forEach((row, originalIndex) => {
    const rendered = createElement("tr");
    const values = [];
    indices.forEach((cellIndex, index) => {
      const cell = row.children[cellIndex];
      const td = createTableCell({ tag: "td", className: "", label: void 0 });
      values.push(nodeText(cell));
      if (index === 0) {
        const link = cell?.querySelector("a[href]");
        if (link) {
          const anchor = dataAnchor(link.getAttribute("href"), "", nodeText(link));
          const flag = sourceImage(cell, ".flag", 24);
          if (flag) {
            const holder = createElement("span");
            appendDataImage(holder, flag, "md3ms-flag", flag.alt);
            anchor.prepend(...holder.childNodes);
          }
          setPlayerCountry(anchor, flag);
          td.append(anchor);
        } else td.textContent = nodeText(cell);
      } else td.textContent = nodeText(cell);
      if (cell?.title) td.title = cell.title;
      rendered.append(td);
    });
    renderedRows.push({ element: rendered, values, originalIndex });
    body.append(rendered);
  });
  let sorted = -1;
  let direction = -1;
  columns.forEach((cell, index) => {
    const th = createTableCell({ tag: "th", className: "", label: void 0 });
    th.scope = "col";
    th.setAttribute("aria-sort", "none");
    const columnLabel = index === 0 ? "Player" : cell.classList.contains("st-rating") ? "Rating 3.0" : cell.classList.contains("st-opkd") ? eco ? "Op. eK-eD" : "Op. K-D" : nodeText(cell);
    const button = createButton({ variant: "text", label: columnLabel, className: "md3-result-action md3ms-sort", onClick: null, href: void 0 });
    button.type = "button";
    button.title = cell.title || "Sort by " + nodeText(cell);
    button.addEventListener("click", () => {
      direction = sorted === index ? -direction : index === 0 ? 1 : -1;
      sorted = index;
      header.querySelectorAll("th").forEach((other) => other.setAttribute("aria-sort", other === th ? direction === 1 ? "ascending" : "descending" : "none"));
      const parse = (value) => {
        if (/^\d+\s*:\s*\d+$/.test(value)) {
          const [a, b] = value.split(":").map(Number);
          return a - b;
        }
        return Number.parseFloat(value.replace(/[+,%]/g, ""));
      };
      const ordered = [...renderedRows].sort((a, b) => {
        const left = a.values[index], right = b.values[index];
        const result = index === 0 ? left.localeCompare(right) : parse(left) - parse(right);
        return (Number.isNaN(result) ? left.localeCompare(right) : result) * direction || a.originalIndex - b.originalIndex;
      });
      ordered.forEach((record) => body.append(record.element));
    });
    th.append(button);
    header.append(th);
  });
  head.append(header);
  table.append(head, body);
  wrap.append(table);
  return wrap;
}
export {
  buildResultPlayerTable
};
