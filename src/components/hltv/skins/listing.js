import { createFilterPanel, adoptFilterPanel } from "../../selection/filters.js";
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { buildSkinGrid } from "./skin-item-card.js";

export function appendSkinListingHeader(root, source, route, pageTitle) {
  const hero = createElement("header", "md3s-hero md3s-compact-hero");
  hero.append(createElement("p", "md3s-kicker", route.split("/").filter(Boolean).slice(0, 2).join(" / ").toUpperCase() || "SKINS"), createElement("h1", "md3s-title", pageTitle));
  const release = sourceText(source, [".skin-collection-header .drops-date"]);
  if (release) hero.append(createElement("p", "md3s-kicker", release));
  root.append(hero);
  const breadcrumbs = source.querySelector(".breadcrumbs");
  const breadcrumbContent = breadcrumbs ? renderProfileDataNode(breadcrumbs, { remaining: 24, images: 0 }) : null;
  if (breadcrumbContent) {
    const nav = createElement("nav", "md3s-breadcrumbs");
    nav.setAttribute("aria-label", "Breadcrumb");
    nav.append(breadcrumbContent);
    root.append(nav);
  }
}

export function buildSkinFilters(filterHeader) {
  const controls = createFilterPanel({ tag: "section", className: "md3s-section md3s-filter-section" });
  controls.append(createElement("h2", "md3s-section-title", "Browse and filter"));
  const row = createElement("div", "md3s-filter-row");
  [".currency-wrapper", ".sort-by-wrapper"].forEach((selector) => {
    const control = filterHeader.querySelector(selector);
    const rendered = control ? renderProfileDataNode(control, { remaining: 80, images: 2 }) : null;
    if (rendered) row.append(rendered);
  });
  if (row.childElementCount) controls.append(row);
  const popup = filterHeader.querySelector(".skins-filters-wrapper");
  const popupContent = popup?.querySelector(".popup-component-content");
  if (popup && popupContent) {
    const wasHidden = popup.classList.contains("hidden");
    const content = createElement("div", "md3s-advanced-filter-content");
    const budget = { remaining: 420, images: 12 };
    // Render hidden native options, preserving the site's popup state on failure.
    if (wasHidden) popup.classList.remove("hidden");
    try {
      Array.from(popupContent.children).forEach((child) => {
        if (child.matches(".popup-close-button,.popup-component-background")) return;
        const rendered = renderProfileDataNode(child, budget);
        if (rendered) content.append(rendered);
      });
    } finally {
      if (wasHidden) popup.classList.add("hidden");
    }
    if (content.childElementCount) {
      const advanced = createElement("details", "md3s-advanced-filters");
      advanced.append(createElement("summary", "", "More filters"), content);
      controls.append(advanced);
    }
  }
  return controls.childElementCount > 1 ? adoptFilterPanel(controls) : null;
}

export function appendSkinListing(catalog, main, isLanding) {
  const products = main.querySelectorAll(".skins-grid .popular-item[href]");
  if (products.length) {
    const section = createElement("section", "md3s-section md3s-products-section");
    section.append(createElement("h2", "md3s-section-title", isLanding ? "Featured skins" : "Skins"));
    const grid = buildSkinGrid(products, { limit: 60 });
    if (grid.childElementCount) section.append(grid);
    const pagination = main.querySelector(".pagination");
    const renderedPagination = pagination ? renderProfileDataNode(pagination, { remaining: 60, images: 0 }) : null;
    if (renderedPagination) {
      const nav = createElement("nav", "md3s-pagination");
      nav.setAttribute("aria-label", "Skin result pages");
      nav.append(renderedPagination);
      section.append(nav);
    }
    catalog.append(section);
  } else {
    Array.from(main.children).forEach((child) => {
      const rendered = renderProfileDataNode(child, { remaining: 360, images: 32 });
      if (!rendered || !rendered.textContent.trim() && !rendered.querySelector("img,a,button,table")) return;
      const section = createElement("section", "md3s-section md3s-detail-section");
      const title = sourceText(child, ["h2", "h3", "h4"]);
      if (title) section.append(createElement("h2", "md3s-section-title", title));
      section.append(rendered);
      catalog.append(section);
    });
  }
}
