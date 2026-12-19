import { updateMatchesFilterSectionState } from "./update-matches-filter-section-state.js";
import { syncMatchStar } from "./sort-controls.js";
function syncMatchFilterCopies(card, source) {
  card.querySelectorAll(".md3m-checkbox[data-source-filter-id]").forEach((control) => {
    const original = source.querySelector("#" + CSS.escape(control.dataset.sourceFilterId));
    if (original) {
      control.checked = original.checked;
      control.classList.toggle("is-checked", original.checked);
      if (original.id === "star-selected") syncMatchStar(card.querySelector(".md3m-filter-icon-button"), original.checked);
    }
  });
  card.querySelectorAll(".md3m-filter-section").forEach(updateMatchesFilterSectionState);
}
export {
  syncMatchFilterCopies
};
