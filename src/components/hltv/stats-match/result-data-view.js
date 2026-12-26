import { renderPerformanceData } from "./performance-data.js";
import { renderEconomyData } from "./economy-data.js";
import { renderHeatmapData } from "./heatmap-data.js";
import { createMetricCard } from "../charts/metric-card.js";
function renderResultDataView(source, container, view, maps) {
  container.classList.add("md3c-view");
  container.dataset.view = view;
  // HLTV serves a map picker instead of data on a whole series.
  const message = source.querySelector(":scope > .standard-box.padding > h1");
  if (message && (view === "economy" || view === "heatmap")) {
    const title = message.textContent.trim();
    const description = message.parentElement.textContent.trim().slice(title.length).trim();
    container.append(createMetricCard({ title, description, className: "md3c-map-notice" }));
    return;
  }
  if (view === "performance") renderPerformanceData(source, container);
  else if (view === "economy") renderEconomyData(source, container);
  else if (view === "heatmap") renderHeatmapData(source, container, maps);
}
export {
  renderResultDataView
};
