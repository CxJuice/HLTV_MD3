import { skinsChartOrigins } from "../../../core/page-state.js";
function restoreSkinsChart(root) {
  const state = skinsChartOrigins.get(root);
  if (!state?.chart || !state.parent) return;
  if (state.nextSibling?.parentNode === state.parent) state.parent.insertBefore(state.chart, state.nextSibling);
  else state.parent.append(state.chart);
  state.chart.classList.remove("md3s-live-chart");
  state.chart.removeAttribute("aria-label");
  state.rangeContainer?.classList.remove("md3s-chart-ranges");
  state.rangeContainer?.querySelectorAll(".chart-range-btn").forEach((button) => {
    button.classList.remove("md3s-chart-range");
    button.removeAttribute("aria-pressed");
  });
  skinsChartOrigins.delete(root);
}
export {
  restoreSkinsChart
};
