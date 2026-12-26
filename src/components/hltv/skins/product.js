import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { buildSkinPlayers } from "./catalog.js";
import { buildSkinGrid } from "./skin-item-card.js";
import { buildSkinDetailHero } from "./skin-detail-hero.js";
import { buildSkinConditionTable } from "./skin-condition-table.js";
import { buildSkinMarketOffers, marketSignature } from "./skin-market-offers.js";
import { buildSkinPriceHistoryContent } from "./skin-price-history-content.js";
import { skinsChartOrigins } from "../../../core/page-state.js";

export function appendSkinProductHeader(root, source, pageTitle, productHeader) {
  const hero = buildSkinDetailHero(source, pageTitle);
  if (hero) root.append(hero);
  const conditionTable = buildSkinConditionTable(productHeader);
  if (conditionTable) {
    const prices = createElement("section", "md3s-section md3s-condition-section");
    prices.append(createElement("h2", "md3s-section-title", "Wear & variant prices"), conditionTable);
    root.append(prices);
  }
}

function appendMarketChart(root, source, priceSection) {
  const partnersSource = source.querySelector(".skin-sidebar .skin-partners-container");
  const visiblePartners = partnersSource?.querySelector(".skin-partners:not(.hidden)");
  const marketChart = createElement("div", "md3s-market-chart-layout");
  if (partnersSource && visiblePartners) {
    const market = createElement("section", "md3s-section md3s-market-section");
    market.append(createElement("h2", "md3s-section-title", sourceText(partnersSource, ["h2"]) || "Price & market availability"));
    market.dataset.sourceSignature = marketSignature(visiblePartners);
    const offers = buildSkinMarketOffers(visiblePartners);
    if (offers) {
      market.append(offers);
    }
    marketChart.append(market);
  }
  if (priceSection) {
    const history = createElement("section", "md3s-section md3s-price-history-section");
    const renderedHistory = buildSkinPriceHistoryContent(priceSection);
    if (renderedHistory) {
      history.append(renderedHistory.content);
      if (renderedHistory.chartMove) skinsChartOrigins.set(root, renderedHistory.chartMove);
    }
    if (history.childElementCount) marketChart.append(history);
  }
  if (marketChart.childElementCount) root.append(marketChart);
}

function appendProductSection(root, sourceSection) {
  const players = buildSkinPlayers(sourceSection.querySelector(".skin-pros-wrapper"));
  if (players) {
    root.append(players);
    return;
  }
  const heading = sourceText(sourceSection, ["h2", "h3"]) || "Skin details";
  const productCards = sourceSection.querySelectorAll(".popular-item[href]");
  if (productCards.length) {
    const related = createElement("section", "md3s-section md3s-related-section");
    related.append(createElement("h2", "md3s-section-title", heading));
    const grid = buildSkinGrid(productCards, { limit: 48 });
    if (grid.childElementCount) {
      related.append(grid);
      root.append(related);
    }
    return;
  }
  const semantic = /pros playing/i.test(heading) ? " md3s-pros-section" : /where to find/i.test(heading) ? " md3s-source-section" : /frequently asked/i.test(heading) ? " md3s-faq-section" : /about/i.test(heading) ? " md3s-about-section" : " md3s-detail-section";
  const section = createElement("section", "md3s-section md3s-rebuilt-source-section" + semantic);
  const rendered = renderProfileDataNode(sourceSection, { remaining: 1800, images: 72, backgroundChecks: 128 });
  if (rendered) {
    section.append(rendered);
    root.append(section);
  }
}

export function appendSkinProduct(root, source, pageSections) {
  appendMarketChart(root, source, pageSections[0]);
  for (const section of pageSections.slice(1)) appendProductSection(root, section);
}
