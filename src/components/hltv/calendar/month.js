import { sourceText } from "../../../data/source.js";
import { createElement } from "../../foundation/element.js";
import { buildCalendarEvent } from "./event.js";
import { createPillAction } from "../../actions/button.js";
export function buildCalendarMonth(source, index, activeRegion, { onExpand } = {}) {
  const headingText = sourceText(source, [":scope > .calendar-title"]) || "Upcoming events";
  const card = createElement("section", "md3cal-month");
  card.append(createElement("h2", "md3cal-month-title", headingText));
  const list = createElement("div", "md3cal-event-list");
  const eventWrappers = Array.from(source.querySelectorAll(".calendar-entry-wrapper:not(.hidden) > .calendar-entry"));
  eventWrappers.forEach((entry) => {
    if (activeRegion !== "region-all" && activeRegion && !entry.classList.contains(activeRegion)) return;
    const row = buildCalendarEvent(entry);
    if (row) list.append(row);
  });
  if (list.childElementCount) card.append(list);
  const expandSource = source.querySelector("button.expand-calendar-btn:not(.hidden):not([hidden])");
  if (expandSource) {
    const expand = createPillAction({ label: expandSource.textContent.replace(/\s+/g, " ").trim() || "Expand events", className: "md3cal-expand", primary: false, compact: false });
    expand.type = "button";
    expand.dataset.calendarExpand = String(index);
    expand.addEventListener("click", () => {
      expandSource.click();
      onExpand?.("expand");
    });
    card.append(expand);
  }
  return list.childElementCount || expandSource ? card : null;
}
