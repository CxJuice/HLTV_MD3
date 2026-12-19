import { createCard } from "../../containment/card.js";
import { pageState } from "../../../core/page-state.js";
import { buildMatchesCalendar } from "./calendar.js";
import { createElement } from "../../foundation/element.js";
import { createButton } from "../../actions/button.js";
import { clearMatchesDateRange } from "./refresh-matches-calendar.js";
import { buildMatchesSchedule } from "./schedule.js";
import { updateMatchesDateRangeFields } from "./update-matches-date-range-fields.js";
function buildMatchesCalendarCard(source) {
  const card = createCard({ tag: "section", className: "md3m-calendar-card", label: void 0 });
  if (pageState.selectedMatchDateRange.start) pageState.selectedMatchCalendarMonth = pageState.selectedMatchDateRange.start.slice(0, 7);
  pageState.draftMatchDateRange = { ...pageState.selectedMatchDateRange };
  const calendar = buildMatchesCalendar(source);
  const actions = createElement("div", "md3m-date-range-actions");
  const clear = createButton({ variant: "text", className: "md3m-date-range-clear", label: "Clear" });
  clear.type = "button";
  clear.addEventListener("click", () => {
    const root = card.closest("#hltv-md3-matches-root");
    clearMatchesDateRange(root, source);
    const schedule = root?.querySelector(".md3m-schedule");
    if (root && schedule) schedule.replaceWith(buildMatchesSchedule(source));
    updateMatchesDateRangeFields(card);
  });
  const apply = createButton({ variant: "filled", className: "md3m-date-range-apply", label: "Apply" });
  apply.type = "button";
  apply.addEventListener("click", () => {
    if (!pageState.draftMatchDateRange.start) return;
    pageState.selectedMatchDateRange = { ...pageState.draftMatchDateRange };
    const root = card.closest("#hltv-md3-matches-root");
    const schedule = root?.querySelector(".md3m-schedule");
    if (root && schedule) schedule.replaceWith(buildMatchesSchedule(source));
    updateMatchesDateRangeFields(root);
  });
  actions.append(clear, apply);
  card.append(calendar, actions);
  updateMatchesDateRangeFields(card);
  return card;
}
export {
  buildMatchesCalendarCard
};
