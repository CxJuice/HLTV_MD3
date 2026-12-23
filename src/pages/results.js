import { mountMobileFilters } from '../components/selection/filters.js';
import { createElement } from "../components/foundation/element.js";
import { buildResultsEventContext } from "../components/hltv/results/event-context.js";
import { buildResultsPagination } from "../components/hltv/results/pagination.js";
import { buildFeaturedResultTabs } from "../components/hltv/results/featured-result-tabs.js";
import { sourceText } from "../data/source.js";
import { buildResultCard } from "../components/hltv/results/result-card.js";
import { buildResultsFilters } from "../components/hltv/results/filters.js";
import { installResultsStyles } from "../components/hltv/results/styles.js";
function rebuildResultsContent(source = document.querySelector(".contentCol .results"), grid = document.querySelector(".colCon")) {
  const sourceFilters = source?.ownerDocument.querySelector(".leftCol .results");
  if (!grid || !source || grid.querySelector("#hltv-md3-results-root")) return;
  const root = createElement("main", "md3-results-root");
  root.id = "hltv-md3-results-root";
  root.setAttribute("aria-label", "Counter-Strike results");
  const eventContext = grid.isConnected && buildResultsEventContext(source);
  if (eventContext) root.append(eventContext);
  const header = createElement("header", "md3r-page-header");
  header.append(createElement("h1", "md3r-page-title", "Results"));
  const topPagination = buildResultsPagination(source.querySelector(".pagination-top"));
  if (topPagination) header.append(topPagination);
  root.append(header);
  const layout = createElement("div", "md3r-layout");
  const main = createElement("div", "md3r-main");
  const featured = buildFeaturedResultTabs(source.querySelector(".big-results"));
  if (featured) main.append(featured);
  const listSource = source.querySelector(".results-holder .results-all");
  Array.from(listSource?.querySelectorAll(":scope > .results-sublist") || []).forEach((groupSource) => {
    const heading = sourceText(groupSource, [":scope > .standard-headline"]);
    const section = createElement("section", "md3r-day-section");
    section.append(createElement("h2", "md3r-section-title", heading || "Results"));
    const cards = createElement("div", "md3r-result-list");
    Array.from(groupSource.querySelectorAll(":scope > .result-con")).forEach((row) => {
      const card = buildResultCard(row);
      if (card) cards.append(card);
    });
    if (cards.childElementCount) section.append(cards);
    if (cards.childElementCount) main.append(section);
  });
  const bottomPagination = buildResultsPagination(source.querySelector(".pagination-bottom"));
  if (bottomPagination) main.append(bottomPagination);
  const filters = buildResultsFilters(sourceFilters);
  if (filters) layout.append(filters, main);
  else layout.append(main);
  root.append(layout);
  mountMobileFilters(layout, filters, 'results');
  grid.classList.add("md3-results-mounted");
  grid.append(root);
  installResultsStyles();
}
export {
  rebuildResultsContent
};
