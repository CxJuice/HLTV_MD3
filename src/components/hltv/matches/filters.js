import { createFilterPanel, adoptFilterPanel } from '../../selection/filters.js';
import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { createButton } from "../../actions/button.js";
import { pageTimeout } from "../../../core/resources.js";
import { syncMatchFilterCopies } from "./sync-match-filter-copies.js";
import { sourceText, sourceImage } from "../../../data/source.js";

import { createCheckbox } from "../../selection/checkbox.js";
import { appendDataImage } from "../../media/image.js";
import { updateMatchesFilterSectionState } from "./update-matches-filter-section-state.js";
function buildMatchesFilters(source, sortControls = null) {
  const card = createFilterPanel({ tag: "section", className: "md3m-filter-card" });
  const titleRow = createElement("header", "md3m-filter-header");
  titleRow.append(createElement("h2", "md3m-filter-title", "Match filters"));
  const oldClearAll = source.querySelector("#clear-all");
  if (oldClearAll) {
    const clear = createButton({ variant: "text", className: "md3m-clear-all", label: "Clear all" });
    clear.type = "button";
    clear.addEventListener("click", () => {
      oldClearAll.click();
      pageTimeout(() => syncMatchFilterCopies(card, source), 80);
    });
    titleRow.append(clear);
  }
  card.append(titleRow);
  if (sortControls) {
    const sortRow = createElement("div", "md3m-filter-sort-row");
    sortRow.append(sortControls);
    card.append(sortRow);
  }
  Array.from(source.querySelectorAll(".matches-filter-section")).forEach((sectionSource, index) => {
    const section = createElement("section", "md3m-filter-section");
    const header = createElement("header", "md3m-filter-section-header");
    const title = sourceText(sectionSource, [".matches-sidebar-filter-title"]) || "Filter";
    const heading = createElement("h3", "md3m-filter-section-heading");
    const toggle = createNativeButton({ className: "md3m-filter-section-toggle", label: void 0 });
    const options = createElement("div", "md3m-filter-options");
    const isTournamentSection = sectionSource.classList.contains("matches-filter-tournament-section");
    const expanded = !isTournamentSection;
    const optionsId = "md3m-filter-options-" + index;
    options.id = optionsId;
    options.hidden = !expanded;
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-controls", optionsId);
    toggle.append(createElement("span", "md3m-filter-section-title", title));
    const count = createElement("span", "md3m-filter-count");
    count.hidden = true;
    count.setAttribute("aria-live", "polite");
    toggle.append(count);
    const chevron = createElement("span", "md3m-filter-chevron");
    chevron.setAttribute("aria-hidden", "true");
    toggle.append(chevron);
    toggle.addEventListener("click", () => {
      const nextExpanded = (toggle.getAttribute("aria-expanded") ?? toggle.ariaExpanded) !== "true";
      toggle.setAttribute("aria-expanded", String(nextExpanded));
      options.hidden = !nextExpanded;
      section.classList.toggle("is-collapsed", !nextExpanded);
    });
    heading.append(toggle);
    header.append(heading);
    const oldClear = sectionSource.querySelector(".matches-sidebar-filter-clear-all");
    if (oldClear) {
      const clear = createButton({ variant: "text", className: "md3m-filter-clear", label: "Clear" });
      clear.type = "button";
      clear.hidden = true;
      clear.setAttribute("aria-label", "Clear " + title + " filters");
      clear.addEventListener("click", () => {
        oldClear.click();
        pageTimeout(() => syncMatchFilterCopies(card, source), 80);
      });
      header.append(clear);
    }
    section.append(header);
    Array.from(sectionSource.querySelectorAll(".matches-filter-row")).forEach((rowSource) => {
      const input = rowSource.querySelector('input[type="checkbox"]');
      if (!input) return;
      const label = createElement("label", "md3m-filter-row");
      const control = createCheckbox({ className: "md3m-checkbox", label: void 0 });
      control.checked = input.checked;
      control.id = "md3m-filter-" + input.id;
      control.dataset.sourceFilterId = input.id;
      control.name = input.name;
      control.value = input.value;
      control.setAttribute("touch-target", "wrapper");
      const sourceName = sourceText(rowSource, [".matches-filter-name-text"]) || input.name || "Filter";
      const sourceRegionCount = ["Europe", "Asia", "Americas"].includes(input.id) ? sourceName.match(/\s*\((\d+)\)\s*$/) : null;
      const optionName = sourceRegionCount ? sourceName.replace(/\s*\(\d+\)\s*$/, "").trim() : sourceName;
      control.dataset.optionLabel = optionName;
      control.setAttribute("aria-label", optionName);
      control.classList.toggle("is-checked", input.checked);
      label.htmlFor = control.id;
      const image = sourceImage(rowSource, ".matches-filter-tournament-img, img");
      if (image) {
        appendDataImage(label, image, "md3m-filter-logo", "");
      } else {
        const placeholder = createElement("span", "md3m-filter-logo-placeholder");
        placeholder.setAttribute("aria-hidden", "true");
        label.append(placeholder);
      }
      label.append(createElement("span", "md3m-filter-name", optionName));
      const optionCountLabel = createElement("span", "md3m-filter-option-count");
      optionCountLabel.setAttribute("aria-hidden", "true");
      label.append(optionCountLabel);
      control.classList.add("md3m-checkbox");
      if (sectionSource.classList.contains("matches-filter-tournament-section")) {
        control.classList.add("md3m-filter-event");
        control.value = input.getAttribute("data-filter-value") || input.id;
      }
      label.append(control);
      options.append(label);
    });
    section.append(options);
    section.classList.toggle("is-collapsed", !expanded);
    card.append(section);
    updateMatchesFilterSectionState(section);
  });
  return adoptFilterPanel(card);
}
export {
  buildMatchesFilters
};
