import { pageState } from "../../../core/page-state.js";
function updateMatchesDateRangeFields(root) {
  if (!root) return;
  const { start, end } = pageState.draftMatchDateRange;
  const draftEnd = end || start;
  const selectedEnd = pageState.selectedMatchDateRange.end || pageState.selectedMatchDateRange.start;
  const apply = root.querySelector(".md3m-date-range-apply");
  if (apply) apply.disabled = !start || start === pageState.selectedMatchDateRange.start && draftEnd === selectedEnd;
  const clear = root.querySelector(".md3m-date-range-clear");
  if (clear) clear.disabled = !start && !pageState.selectedMatchDateRange.start;
}
export {
  updateMatchesDateRangeFields
};
