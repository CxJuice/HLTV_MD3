import { createElement } from "../../foundation/element.js";
import { createActionLink } from "../../actions/button.js";
import { createFilterGroup, createFilterPanel } from "../../selection/filters.js";
import { location } from "../../../core/navigation.js";
import { addStatsAgeFilter } from "../stats/age-filter.js";
import { addCountrySearch } from "../stats/country-filter.js";

// The source has one container for all headers. Give each header its own
// disclosure so the generic filter decorator can bind them independently.
function advancedFilters(source) {
  const filters = createElement("div", "md3pe-filter-source");
  filters.append(createElement("h2", "md3-filter-title", "Advanced filters"));
  for (const header of source.querySelectorAll(".filter-column-header")) {
    const title = header.textContent.trim();
    const content = header.nextElementSibling;
    if (!content || ["Period", "Status", "Team level", "Maps"].includes(title)) continue;
    const group = createFilterGroup({ title, open: header.classList.contains("open") || !!content.querySelector(".selected:not(:first-child)") });
    const body = group.lastElementChild;
    const range = content.querySelector(".filter-age-range");
    const search = content.querySelector("[data-country-search]");
    if (range) {
      body.append(range);
      addStatsAgeFilter(body, group.firstElementChild);
      range.remove();
      body.querySelectorAll("input").forEach(input => input.classList.add("filter-age-input"));
    } else if (search) {
      addCountrySearch(body, content, group.firstElementChild);
    } else {
      const links = content.querySelectorAll("a.sidebar-single-line-item");
      if (links.length) body.append(...links);
      else body.append(...content.children);
    }
    filters.append(group);
  }
  return filters;
}

export function buildPlayerFilters(quickFilters, filterSource) {
  const quickCard = createFilterPanel({ tag: "section", className: "md3pe-card md3pe-quick-card" });
  const quickHeading = createElement("header", "md3pe-directory-header");
  quickHeading.append(createElement("h2", "md3pe-section-title", "Filters"), createActionLink("/players/explore", "md3pe-reset", "Reset", { compact: true }));
  quickCard.append(quickHeading);
  quickFilters.classList.add("md3pe-quick-filters");
  for (const form of quickFilters.querySelectorAll("form[data-select-navigation]")) {
    const select = form.querySelector("select")?.cloneNode(true);
    if (!select?.querySelector("option[data-link]")) continue;
    select.setAttribute("aria-label", form.previousElementSibling?.textContent.trim() || select.name);
    for (const option of select.options) option.value = option.dataset.link;
    select.onchange = () => {
      if (/^\/players\/explore(?:\?|$)/.test(select.value)) location.assign(select.value);
    };
    form.replaceWith(select);
  }
  quickCard.append(quickFilters);
  const filterCard = createFilterPanel({ tag: "section", className: "md3pe-card md3pe-filter-card" });
  filterCard.append(advancedFilters(filterSource));
  const sidebar = createElement("aside", "md3pe-filters");
  sidebar.append(quickCard, filterCard);
  return { sidebar, filterCard };
}
