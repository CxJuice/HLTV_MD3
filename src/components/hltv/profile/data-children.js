import { createListItem } from "../../collections/list-item.js";
import { createElement } from "../../foundation/element.js";
import { createTableCell } from "../../collections/table.js";
import { createPillAction } from "../../actions/button.js";
import { needsCompleteTable, createTableBudget } from "./data-table.js";

function appendMoreControl(childOutput, tag, more) {
  if (tag === "ul" || tag === "ol") {
    const item = createListItem({ className: "md3p-data-more-item" });
    item.append(more);
    childOutput.append(item);
  } else if (tag === "tbody" || tag === "table") {
    const row = createElement("tr", "md3p-data-more-row");
    const cell = createTableCell({ tag: "td", className: "md3p-data-more-cell", label: void 0 });
    cell.colSpan = 99;
    cell.append(more);
    row.append(cell);
    if (tag === "table") {
      let body = childOutput.querySelector("tbody");
      if (!body) {
        body = createElement("tbody");
        childOutput.append(body);
      }
      body.append(row);
    } else childOutput.append(row);
  } else if (tag !== "a" && tag !== "label" && tag !== "summary") childOutput.append(more);
}

// Keep each continuation bound to its own cursor. Table rows use a separate
// budget so a large table cannot consume the rest of a profile panel.
export function appendProfileChildren(source, childOutput, tag, budget, depth, renderChild) {
  const completeTable = needsCompleteTable(source);
  const initialBudget = tag === "table" ? createTableBudget(source, budget, completeTable) : budget;
  const childNodes = Array.from(source.childNodes);
  const inline = tag === "a" || tag === "label" || tag === "summary";
  const limit = completeTable ? childNodes.length : tag === "table" || tag === "tbody" ? 42 : tag === "ul" || tag === "ol" ? 32 : 70;
  let childCursor = 0;
  const appendChildBatch = (batchBudget, batchLimit = limit) => {
    let processed = 0;
    while (childCursor < childNodes.length && processed < batchLimit && batchBudget.remaining > 0) {
      const child = childNodes[childCursor++];
      processed += 1;
      const rendered = renderChild(child, batchBudget, depth + 1);
      if (rendered) childOutput.append(rendered);
    }
    if (childCursor >= childNodes.length) return;
    const more = createPillAction({ label: "Show more items (" + (childNodes.length - childCursor) + ")", className: "md3p-data-more", primary: false, compact: false });
    more.type = "button";
    more.setAttribute("aria-label", "Show more items");
    more.addEventListener("click", () => {
      const placeholder = more.closest(".md3p-data-more-row,.md3p-data-more-item") || more;
      placeholder.remove();
      appendChildBatch({
        remaining: 1200, images: 96, backgroundChecks: 64,
        onSourceChange: budget.onSourceChange, decorate: budget.decorate
      });
    }, { once: true });
    appendMoreControl(childOutput, tag, more);
  };
  appendChildBatch(initialBudget, budget.sections || inline ? childNodes.length : limit);
}
