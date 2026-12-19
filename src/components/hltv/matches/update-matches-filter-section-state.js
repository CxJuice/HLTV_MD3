function updateMatchesFilterSectionState(section) {
  if (!section) return;
  const selectedCount = Array.from(section.querySelectorAll(".md3m-checkbox")).filter((control) => control.checked).length;
  const count = section.querySelector(".md3m-filter-count");
  const clear = section.querySelector(".md3m-filter-clear");
  if (count) {
    count.textContent = String(selectedCount);
    count.hidden = selectedCount === 0;
    count.setAttribute("aria-label", selectedCount + " selected");
  }
  if (clear) clear.hidden = selectedCount === 0;
  section.classList.toggle("has-selection", selectedCount > 0);
}
export {
  updateMatchesFilterSectionState
};
