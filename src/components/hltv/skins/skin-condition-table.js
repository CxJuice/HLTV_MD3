import { createNativeButton } from "../../actions/native-button.js";
import { sourceText } from "../../../data/source.js";
import { createElement } from "../../foundation/element.js";

function buildSkinConditionTable(header) {
  const entries = Array.from(header?.querySelectorAll(".skin-condition-price-wrapper") || []);
  if (!entries.length) return null;
  const wearGrades = ["Factory New", "Minimal Wear", "Field-Tested", "Well Worn", "Battle-Scarred"];
  const variants = [
    { key: "regular", label: "Standard", prefix: "" },
    { key: "stattrak", label: "StatTrak™", prefix: "StatTrak™" },
    { key: "souvenir", label: "Souvenir", prefix: "Souvenir" }
  ];
  const cells = /* @__PURE__ */ new Map();
  entries.forEach((entry) => {
    const rawCondition = sourceText(entry, [".skin-condition-condition"]);
    const variant = variants.find((item) => item.prefix && rawCondition.startsWith(item.prefix)) || variants[0];
    const wear = rawCondition.replace(/^(?:StatTrak™|Souvenir)\s*/, "").trim();
    if (!wear || !wearGrades.includes(wear)) return;
    cells.set(variant.key + ":" + wear, entry);
  });
  const table = createElement("div", "md3s-condition-table");
  table.setAttribute("role", "table");
  table.setAttribute("aria-label", "Skin prices by wear grade and variant");
  const heading = createElement("div", "md3s-condition-header");
  heading.setAttribute("role", "row");
  heading.append(createElement("span", "md3s-condition-grade", "Wear grade"));
  variants.forEach((variant) => heading.append(createElement("span", "md3s-condition-variant", variant.label)));
  for (const cell of heading.children) cell.setAttribute("role", "columnheader");
  table.append(heading);
  wearGrades.forEach((wear) => {
    if (!variants.some((variant) => cells.has(variant.key + ":" + wear))) return;
    const row = createElement("div", "md3s-condition-row");
    row.setAttribute("role", "row");
    row.append(createElement("strong", "md3s-condition-grade", wear));
    row.firstElementChild.setAttribute("role", "rowheader");
    variants.forEach((variant) => {
      const sourceCell = cells.get(variant.key + ":" + wear);
      if (!sourceCell) {
        const unavailable = createElement("span", "md3s-condition-unavailable", "—");
        unavailable.setAttribute("aria-label", variant.label + ", " + wear + ": unavailable");
        unavailable.setAttribute("role", "cell");
        row.append(unavailable);
        return;
      }
      const price = sourceText(sourceCell, [".skin-condition-price-from"]) || "—";
      const button = createNativeButton({ className: "md3s-condition-cell", label: price });
      button.type = "button";
      button.setAttribute("aria-label", variant.label + ", " + wear + ": " + price);
      button.setAttribute("aria-pressed", sourceCell.classList.contains("selected") ? "true" : "false");
      button.addEventListener("click", () => sourceCell.click());
      const cell = createElement("div", "md3s-price-cell");
      cell.setAttribute("role", "cell");
      cell.append(button);
      row.append(cell);
    });
    table.append(row);
  });
  return table;
}
export {
  buildSkinConditionTable
};
