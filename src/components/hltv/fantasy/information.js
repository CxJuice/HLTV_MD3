import { createCard } from "../../containment/card.js";
import { sourceText } from "../../../data/source.js";
import { createElement } from "../../foundation/element.js";
import { createTable } from "../../collections/table.js";
import { dataAnchor } from "../../navigation/link.js";
import { safeProfileHref } from "../profile/model.js";

function appendSeasonCopy(parent, source) {
  for (const node of source.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) parent.append(node.textContent);
    if (!(node instanceof Element) || node.matches("script,style,[hidden],.hidden")) continue;
    const href = node.matches("a[href]") && safeProfileHref(node.getAttribute("href"));
    if (href) parent.append(dataAnchor(href, "md3fant-info-link", node.textContent));
    else if (node.matches("li,ul,ol,br,strong")) {
      const child = document.createElement(node.localName);
      appendSeasonCopy(child, node);
      parent.append(child);
    } else appendSeasonCopy(parent, node);
  }
}
function buildFantasyInformation(source) {
  if (!source) return null;
  const section = createCard({ tag: "section", className: "md3fant-card md3fant-information", label: void 0 });
  const header = sourceText(source, ["h2", "h3", ".sub-headline"]);
  section.append(createElement("h2", "md3fant-section-title", header || "Season information"));
  for (const info of source.querySelectorAll(".season-info")) {
    if (info.querySelector("table")) continue;
    const copy = createElement("div", "md3fant-information-copy");
    appendSeasonCopy(copy, info);
    section.append(copy);
  }
  const awards = source.querySelectorAll(".prize-container");
  if (awards.length) {
    const prizes = createElement("dl", "md3fant-prizes");
    for (const award of awards) {
      const rank = sourceText(award, [".prize-placement"]);
      prizes.append(createElement("dt", "", rank), createElement("dd", "", award.textContent.replace(rank, "").trim()));
    }
    section.append(prizes);
  }
  source.querySelectorAll(":scope > p, :scope > div > p, :scope > ul, :scope > ol").forEach((item) => {
    if (item.closest(".season-info")) return;
    const copy = createElement(item.localName, "md3fant-information-copy");
    appendSeasonCopy(copy, item);
    if (copy.textContent.trim()) section.append(copy);
  });
  const sourceTable = source.querySelector("table.points-table, .season-info table");
  if (sourceTable) {
    const table = createTable({ className: "md3fant-points-table" });
    Array.from(sourceTable.rows).forEach((row) => {
      const tr = document.createElement("tr");
      Array.from(row.cells).forEach((cell) => tr.append(createElement(row.rowIndex === 0 ? "th" : "td", "", cell.textContent.trim())));
      table.append(tr);
    });
    section.append(table);
  }
  return section;
}
export {
  buildFantasyInformation
};
