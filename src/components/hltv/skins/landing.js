import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { buildSkinCategoryCard } from "./skin-category-card.js";
import { buildSkinPlayers } from "./catalog.js";
import { buildSkinReleaseCard } from "./skin-release-card.js";
import { buildSkinGrid } from "./skin-item-card.js";
import { createActionLink } from "../../actions/button.js";

export function appendSkinLanding(root, source, splash, pageTitle) {
  const hero = createElement("header", "md3s-hero");
  hero.append(createElement("p", "md3s-kicker", "SKINS"), createElement("h1", "md3s-title", sourceText(splash, ["h1"]) || pageTitle));
  const description = sourceText(splash, [".header-description", "p"]);
  if (description) hero.append(createElement("p", "md3s-description", description));
  const search = splash.querySelector(".search-wrap");
  const searchContent = search ? renderProfileDataNode(search, { remaining: 48, images: 2 }) : null;
  if (searchContent) hero.append(searchContent);
  root.append(hero);
  const categorySources = Array.from(source.querySelectorAll(":scope > .quick-links-grid > a.quick-link[href]"));
  const categoryGrid = createElement("div", "md3s-category-grid");
  categorySources.forEach((item) => {
    const card = buildSkinCategoryCard(item);
    if (card) categoryGrid.append(card);
  });
  if (categoryGrid.childElementCount) {
    const categories = createElement("section", "md3s-section md3s-category-section");
    categories.append(createElement("h2", "md3s-section-title", "Browse by category"), categoryGrid);
    root.append(categories);
  }
  const players = buildSkinPlayers(source.querySelector(".skin-players"));
  if (players) root.append(players);
  const releaseSource = source.querySelector(":scope > .newest-releases");
  if (releaseSource) {
    const releases = createElement("section", "md3s-section");
    const releaseTitle = sourceText(releaseSource, ["h2"]) || "Newest crates and collections";
    releases.append(createElement("h2", "md3s-section-title", releaseTitle));
    const grid = createElement("div", "md3s-release-grid");
    Array.from(releaseSource.querySelectorAll(".newest-release[href]")).slice(0, 4).forEach((item) => {
      const card = buildSkinReleaseCard(item);
      if (card) grid.append(card);
    });
    if (grid.childElementCount) releases.append(grid);
    if (releases.childElementCount > 1) root.append(releases);
  }
  const moversSource = source.querySelector(".popular-items-slider-section, .popular-items-slider");
  if (moversSource) {
    const movers = createElement("section", "md3s-section");
    movers.append(createElement("h2", "md3s-section-title", sourceText(moversSource, [".carousel-slider-header-wrapper", "h2"]) || "Price moves this week"));
    const items = moversSource.querySelectorAll(".popular-items-slider-slider > .popular-item[href], .carousel-slider-elements > .popular-item[href]");
    const grid = buildSkinGrid(items, { includeChange: true });
    if (grid.childElementCount) {
      movers.append(grid);
      root.append(movers);
    }
  }
}

export function appendFeaturedSkins(root, pageSections) {
  pageSections.forEach((sourceSection) => {
    const heading = sourceText(sourceSection, ["h2", "h3"]) || "Featured skins";
    const headingLink = sourceSection.querySelector("h2 a[href],h3 a[href]");
    const section = createElement("section", "md3s-section");
    const sectionHeader = createElement("header", "md3s-section-header");
    sectionHeader.append(createElement("h2", "md3s-section-title", heading));
    if (headingLink) sectionHeader.append(createActionLink(headingLink.getAttribute("href"), "md3s-section-action", headingLink.textContent.trim() || "View all", { primary: false, compact: true }));
    section.append(sectionHeader);
    const grid = buildSkinGrid(sourceSection.querySelectorAll(".popular-item[href]"));
    if (grid.childElementCount) {
      section.append(grid);
      root.append(section);
    }
  });
}
