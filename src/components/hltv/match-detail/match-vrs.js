import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { appendDataImage } from "../../media/image.js";
function buildMatchVrs(source) {
  const native = source.querySelector(".vrs-forecast-container");
  if (!native) return null;
  const section = createCard({ tag: "section", className: "md3md-card", label: void 0 });
  section.append(createElement("h2", "md3md-card-title", sourceText(native, [".win-header"]) === "result" ? "VRS result" : "VRS forecast"));
  const table = createTable({ className: "md3md-vrs-table" });
  const header = createElement("tr");
  const losses = native.querySelectorAll(".vrs-forecast-right .vrs-forecast-numbers-wrapper");
  const forecast = losses.length > 0;
  (forecast ? ["Team", "Current", "If team wins", "If team loses"] : ["Team", "Before", "Change", "Rank"]).forEach((label) => {
    const th = createTableCell({ tag: "th", className: "", label });
    th.scope = "col";
    header.append(th);
  });
  const thead = createElement("thead");
  thead.append(header);
  const body = createElement("tbody");
  const before = native.querySelectorAll(".vrs-forecast-left-numbers .vrs-forecast-numbers-wrapper");
  const after = native.querySelectorAll(".vrs-forecast-middle .vrs-forecast-numbers-wrapper");
  native.querySelectorAll(".vrs-forecast-team-row").forEach((team, index) => {
    const row = createElement("tr");
    const name = createTableCell({ tag: "th", className: "md3md-vrs-team", label: void 0 });
    name.scope = "row";
    const logo = sourceImage(team, ".logo", 28);
    if (logo) appendDataImage(name, logo, "md3md-small-logo", "");
    name.append(createElement("span", "", sourceText(team, [".vrs-forecast-team-name"])));
    const change = sourceText(after[index], [".vrs-forecast-points"]);
    if (forecast) {
      row.append(name);
      for (const entry of [before[index], after[index], losses[index]]) {
        const points = sourceText(entry, [".vrs-forecast-points"]) || "—";
        const rank = sourceText(entry, [".vrs-forecast-ranking"]);
        const cell = createTableCell({tag:"td",className:points.startsWith("+") ? "md3md-positive" : points.startsWith("-") ? "md3md-negative" : "",label:points});
        if (rank) cell.append(createElement("div","md3md-muted",rank));
        row.append(cell);
      }
    } else row.append(name, createTableCell({ tag: "td", className: "", label: sourceText(before[index], [".vrs-forecast-points"]) }), createTableCell({ tag: "td", className: change.startsWith("+") ? "md3md-positive" : change.startsWith("-") ? "md3md-negative" : "", label: change }), createTableCell({ tag: "td", className: "", label: sourceText(before[index], [".vrs-forecast-ranking"]) + " → " + sourceText(after[index], [".vrs-forecast-ranking"]) }));
    body.append(row);
  });
  table.append(thead, body);
  section.append(table);
  const explanation = sourceText(native.previousElementSibling, [".vrs-popup"]);
  if (explanation) section.append(createElement("p", "md3md-muted md3md-vrs-explanation", explanation));
  return section;
}
export {
  buildMatchVrs
};
