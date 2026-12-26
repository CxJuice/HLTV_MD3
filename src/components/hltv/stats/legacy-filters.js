import { createFilterPanel, createFilterField } from "../../selection/filters.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceText } from "../../../data/source.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { safeStatsPageHref } from "./model.js";
import { location } from "../../../core/navigation.js";

// Overview selects delegate to the site's change handlers. Listing selects
// instead carry a data-link per option, including disabled placeholders.
export function buildOverviewFilters(source) {
  const aside = createElement("aside", "md3s-aside");
  const filterCard = createFilterPanel({ tag: "section", className: "md3s-filter-card" });
  filterCard.append(createElement("h2", "md3s-filter-title", "Statistics filters"));
  const topMenu = source.querySelector(".stats-top-menu");
  const filterGrid = createElement("div", "md3s-filter-grid");
  Array.from(topMenu?.querySelectorAll(".stats-sub-navigation-title") || []).forEach((groupSource) => {
    const label = sourceText(groupSource, [".tab-title"]) || "Filter";
    const sourceSelect = groupSource.querySelector("select");
    if (sourceSelect) {
      const field = createFilterField({ className: "md3s-filter-field" });
      field.append(createElement("span", "md3s-filter-label", label));
      const control = createNativeControl({ tag: "select", className: "md3s-select", label: void 0 });
      Array.from(sourceSelect.options).forEach((option) => {
        const copy = createNativeControl({ tag: "option", className: "", label: void 0 });
        copy.value = option.value;
        copy.textContent = option.textContent;
        control.append(copy);
      });
      control.value = sourceSelect.value;
      control.addEventListener("change", () => {
        sourceSelect.value = control.value;
        sourceSelect.dispatchEvent(new Event("change", { bubbles: true }));
      });
      field.append(control);
      filterGrid.append(field);
      return;
    }
    const mapLinks = Array.from(topMenu?.querySelectorAll("a[href]") || []).filter((item) => item.getAttribute("href")?.startsWith("/stats") && !item.classList.contains("stats-quick-navigation"));
    if (mapLinks.length) {
      const group = document.createElement("details");
      group.className = "md3s-map-filter";
      const summary = document.createElement("summary");
      summary.textContent = label + " · " + (mapLinks.find((item) => item.classList.contains("active"))?.textContent.trim() || "All");
      group.append(summary);
      const options = createElement("div", "md3s-map-options");
      mapLinks.forEach((item) => {
        const link = dataAnchor(item.getAttribute("href"), "md3s-map-link", item.textContent.trim());
        if (item.classList.contains("active")) link.classList.add("is-active");
        options.append(link);
      });
      group.append(options);
      filterGrid.append(group);
    }
  });
  filterCard.append(filterGrid);
  aside.append(filterCard);
  return aside;
}

export function buildListingFilters(source) {
  const aside = createElement("aside", "md3sl-aside");
  const filters = Array.from(source.querySelectorAll(".stats-top-menu .stats-sub-navigation-title"));
  if (filters.length) {
    const filterCard = createFilterPanel({ tag: "section", className: "md3sl-card md3sl-filters" });
    filterCard.append(createElement("h2", "md3sl-card-title", "Statistics filters"));
    filters.forEach((groupSource) => {
      const label = sourceText(groupSource, [".tab-title"]) || "Filter";
      const selectSource = groupSource.querySelector("select");
      if (selectSource) {
        const field = createFilterField({ className: "md3sl-filter-field" });
        field.append(createElement("span", "md3sl-filter-label", label));
        const control = createNativeControl({ tag: "select", className: "md3sl-select", label: void 0 });
        const destinations = [];
        Array.from(selectSource.options).forEach((option, index) => {
          const copy = createNativeControl({ tag: "option", className: "", label: void 0 });
          copy.value = String(index);
          copy.textContent = option.textContent.replace(/\s+/g, " ").trim();
          copy.selected = option.selected;
          copy.disabled = option.disabled;
          destinations.push(option.getAttribute("data-link") || "");
          control.append(copy);
        });
        control.setAttribute("aria-label", label);
        control.addEventListener("change", () => {
          const href = safeStatsPageHref(destinations[Number(control.value)] || "");
          if (href) location.assign(href);
        });
        field.append(control);
        filterCard.append(field);
        return;
      }
      const mapOptions = groupSource.nextElementSibling?.matches(".stats-sub-navigation-simple-filter-map-hover") ? groupSource.nextElementSibling : null;
      const links = Array.from(groupSource.querySelectorAll("a[href]")).concat(Array.from(mapOptions?.querySelectorAll("a[href]") || []));
      if (!links.length) return;
      const group = document.createElement("details");
      group.className = "md3sl-filter-group";
      group.append(createElement("summary", "", label));
      const options = createElement("div", "md3sl-filter-options");
      links.forEach((item) => {
        const href = safeStatsPageHref(item.getAttribute("href"));
        if (!href) return;
        const chip = dataAnchor(href, "md3sl-filter-chip", item.textContent.trim());
        if (item.classList.contains("active")) {
          chip.classList.add("is-active");
          chip.setAttribute("aria-current", "page");
        }
        options.append(chip);
      });
      if (options.childElementCount) group.append(options);
      filterCard.append(group);
    });
    aside.append(filterCard);
  }
  return aside.childElementCount ? aside : null;
}
