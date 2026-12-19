import { createElement } from "../../foundation/element.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { skinsChartRangeBound } from "../../../core/page-state.js";
import { pageFrame } from "../../../core/resources.js";
function buildSkinPriceHistoryContent(sourceSection) {
  if (!sourceSection) return null;
  const content = createElement("div", "md3s-price-history-content");
  const currencyHeader = sourceSection.querySelector(".skin-price-history-header");
  const activeChart = sourceSection.querySelector(".skins-chart-container:not(.hidden)");
  const activeStats = sourceSection.querySelector(".skins-price-statistics:not(.hidden)");
  const renderedHeader = currencyHeader ? renderProfileDataNode(currencyHeader, { remaining: 720, images: 4, backgroundChecks: 24 }) : null;
  if (renderedHeader) content.append(renderedHeader);
  const sourceRanges = activeChart?.querySelector(".skins-chart-ranges");
  if (sourceRanges) {
    sourceRanges.classList.add("md3s-chart-ranges");
    sourceRanges.querySelectorAll(".chart-range-btn").forEach((button) => {
      button.classList.add("md3s-chart-range");
      button.setAttribute("aria-pressed", button.classList.contains("active") ? "true" : "false");
    });
    if (!skinsChartRangeBound.has(sourceRanges)) {
      sourceRanges.addEventListener("click", (event) => {
        if (!event.target.closest(".chart-range-btn")) return;
        pageFrame(() => {
          sourceRanges.querySelectorAll(".chart-range-btn").forEach((button) => {
            button.setAttribute("aria-pressed", button.classList.contains("active") ? "true" : "false");
          });
        });
      });
      skinsChartRangeBound.add(sourceRanges);
    }
  }
  let chartMove = null;
  if (activeChart) {
    chartMove = { chart: activeChart, parent: activeChart.parentElement, nextSibling: activeChart.nextSibling, rangeContainer: sourceRanges };
    activeChart.classList.add("md3s-live-chart");
    activeChart.setAttribute("aria-label", "Price history chart");
    content.append(activeChart);
  }
  const renderedStats = activeStats ? renderProfileDataNode(activeStats, { remaining: 480, images: 0, backgroundChecks: 24 }) : null;
  if (renderedStats) content.append(renderedStats);
  return content.childElementCount ? { content, chartMove } : null;
}
export {
  buildSkinPriceHistoryContent
};
