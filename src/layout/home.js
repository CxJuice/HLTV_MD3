import { createElement } from "../components/foundation/element.js";
import { homeDisclosure } from "../components/hltv/home/disclosure.js";

// Keep each rail independent: expanding a sidebar never repacks the news feed.
function buildHomeColumns({ root, main, support }) {
  const columns = createElement("div", "md3n-home-columns");
  const left = createElement("aside", "md3n-home-stack md3n-home-left");
  left.setAttribute("aria-label", "Rankings and events");
  left.dataset.md3HomeSidebar = "true";
  const news = createElement("div", "md3n-home-stack md3n-home-main");
  news.setAttribute("role", "region");
  news.setAttribute("aria-label", "Latest news and matches");
  const right = createElement("aside", "md3n-home-stack md3n-home-scores");
  right.setAttribute("aria-label", "Results and community");
  right.dataset.md3HomeSidebar = "true";
  const lead = createElement("div", "md3n-home-lead");
  const archive = createElement("div", "md3n-home-archive");
  archive.setAttribute("role", "region");
  archive.setAttribute("aria-label", "Earlier news");
  Array.from(main.children).forEach(node => (node.matches(".md3n-news-grid") ? archive : lead).append(node));
  news.append(lead, archive);
  for (const name of ["md3n-ranking-module", "md3n-events-module", "md3n-player-module", "md3n-gallery-module", "md3n-fpl-module"]) {
    const card = support.querySelector("." + name);
    if (card) left.append(card);
  }
  for (const name of ["md3n-result-module", "md3n-activity-module", "md3n-transfers", "md3n-game-module"]) {
    const card = support.querySelector("." + name);
    if (card) right.append(card);
  }
  right.append(...support.children);
  for (const column of [left, right]) {
    const rail = createElement("div", "md3n-home-rail");
    rail.append(...column.children);
    column.append(rail);
  }
  columns.append(left, news, right);
  root.append(columns);
  const matches = lead.querySelector(".md3n-match-module");
  if (matches) {
    homeDisclosure(matches, true, root);
    const badges = matches.querySelector(".md3n-match-badges");
    if (badges) matches.querySelector(".md3-card-header-actions")?.prepend(badges);
  }
  for (const card of columns.querySelectorAll("[data-md3-home-sidebar] .md3n-module")) {
    homeDisclosure(card, card.matches(".md3n-activity-module,.md3n-ranking-module,.md3n-events-module,.md3n-player-module,.md3n-game-module,.md3n-transfers,.md3n-fpl-module"), root);
  }
  return columns;
}
export { buildHomeColumns };
