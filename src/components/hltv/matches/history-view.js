import { pageState } from "../../../core/page-state.js";
import { updateMatchesFilterSectionState } from "./update-matches-filter-section-state.js";
import { buildMatchesSchedule } from "./schedule.js";
import { refreshMatchesCalendar } from "./refresh-matches-calendar.js";
import { updateMatchesDateRangeFields } from "./update-matches-date-range-fields.js";

export function captureNavigationView() {
  const root = document.getElementById("hltv-md3-matches-root");
  if (!root) return null;
  return { matches: {
    range: { ...pageState.selectedMatchDateRange },
    month: pageState.selectedMatchCalendarMonth,
    selected: Array.from(root.querySelectorAll(".md3m-checkbox")).filter((control) => control.checked).map((control) => control.dataset.sourceFilterId),
    timeSort: root.querySelector(".md3m-sort-button.is-active")?.dataset.md3SortTime === "true"
  } };
}

export function restoreNavigationView(view) {
  const saved = view?.matches;
  const root = document.getElementById("hltv-md3-matches-root");
  const source = document.querySelector(".matches-v4");
  if (!saved || !root || !source) return;
  pageState.selectedMatchDateRange = { ...saved.range };
  pageState.draftMatchDateRange = { ...saved.range };
  pageState.selectedMatchCalendarMonth = saved.month || "";
  const selected = new Set(saved.selected || []);
  root.querySelectorAll(".md3m-checkbox").forEach((control) => {
    control.checked = selected.has(control.dataset.sourceFilterId);
    control.classList.toggle("is-checked", control.checked);
    const original = source.querySelector('input[id="' + CSS.escape(control.dataset.sourceFilterId) + '"]');
    if (original) original.checked = control.checked;
  });
  root.querySelectorAll(".md3m-filter-section").forEach(updateMatchesFilterSectionState);
  root.querySelectorAll(".md3m-sort-button").forEach((button) => {
    const active = button.dataset.md3SortTime === "true" === Boolean(saved.timeSort);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  root.querySelector(".md3m-schedule")?.replaceWith(buildMatchesSchedule(source));
  const calendar = root.querySelector(".md3m-calendar");
  if (calendar) refreshMatchesCalendar(calendar, source);
  updateMatchesDateRangeFields(root);
}
