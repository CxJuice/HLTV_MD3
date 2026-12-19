import { renderProfileRankingLineChart } from "./ranking-line-chart.js";
import { createElement } from "../../foundation/element.js";
function renderProfileChart(source) {
  const host = source.closest("[data-chartjs-config]");
  const raw = host?.getAttribute("data-chartjs-config") || "";
  const isTeamRankingChart = Boolean(host?.matches(".graph") && source.closest(".teamProfile"));
  const maxConfigLength = isTeamRankingChart ? 4 * 1024 * 1024 : 16e4;
  if (!raw || raw.length > maxConfigLength) return null;
  let chart;
  try {
    chart = JSON.parse(raw);
  } catch (_) {
    return null;
  }
  if (isTeamRankingChart && chart.type === "line") return renderProfileRankingLineChart(chart);
  const datasets = Array.isArray(chart?.data?.datasets) ? chart.data.datasets.slice(0, 6) : [];
  const labels = Array.isArray(chart?.data?.labels) ? chart.data.labels.map((label) => String(label ?? "")) : [];
  if (!datasets.length || !labels.length || !["bar", "line"].includes(chart.type)) return null;
  const parsing = chart.data.parsing || {};
  const series = datasets.map((dataset, datasetIndex) => {
    const values = Array.isArray(dataset.data) ? dataset.data : [];
    const colorAt = (index) => {
      const candidate = Array.isArray(dataset.backgroundColor) ? dataset.backgroundColor[index] : Array.isArray(dataset.borderColor) ? dataset.borderColor[index] : dataset.backgroundColor || dataset.borderColor;
      return typeof candidate === "string" && /^#[0-9a-f]{3,8}$/i.test(candidate) ? candidate : "var(--md-sys-color-primary)";
    };
    const byCategory = /* @__PURE__ */ new Map();
    values.forEach((entry, index) => {
      const object = entry && typeof entry === "object" ? entry : null;
      const xValue = object?.[parsing.xAxisKey];
      const yValue = object?.[parsing.yAxisKey];
      const labelValue = [object?.category, xValue, yValue].find((value2) => typeof value2 === "string" && value2.trim() && !Number.isFinite(Number(value2)));
      const category = String(labelValue || labels[index] || "");
      const rawValue = [xValue, yValue, object?.value, object?.y, entry].find((value2) => value2 !== void 0 && value2 !== null && value2 !== "" && Number.isFinite(Number(value2)));
      const value = Number(rawValue);
      if (category && Number.isFinite(value)) byCategory.set(category, { value, color: colorAt(index) });
    });
    return { label: String(dataset.label || "Value"), byCategory, color: colorAt(0), datasetIndex };
  });
  const categories = labels.slice(0, 48);
  const maxValue = Math.max(0, ...series.flatMap((item) => categories.map((label) => Math.max(0, item.byCategory.get(label)?.value || 0))));
  if (!maxValue) return null;
  const xTitle = String(chart.options?.scales?.x?.title?.text || "");
  const yTitle = String(chart.options?.scales?.y?.title?.text || "");
  const accessibleName = [xTitle, yTitle].filter(Boolean).join(" by ") || "Statistics chart";
  const output = createElement("div", "md3p-data-chart");
  output.setAttribute("role", "group");
  output.setAttribute("aria-label", accessibleName);
  if (series.length > 1) {
    const legend = createElement("div", "md3p-data-chart-legend");
    series.forEach((item) => {
      const entry = createElement("span", "md3p-data-chart-legend-item");
      const swatch = createElement("span", "md3p-data-chart-swatch");
      swatch.style.backgroundColor = item.color;
      swatch.setAttribute("aria-hidden", "true");
      entry.append(swatch, createElement("span", "", item.label));
      legend.append(entry);
    });
    output.append(legend);
  }
  const rows = createElement("div", "md3p-data-chart-rows");
  categories.forEach((category) => {
    const row = createElement("div", "md3p-data-chart-row");
    row.append(createElement("span", "md3p-data-chart-category", category));
    const tracks = createElement("div", "md3p-data-chart-series");
    series.forEach((item) => {
      const point = item.byCategory.get(category);
      if (!point) return;
      const trackRow = createElement("div", "md3p-data-chart-series-row");
      const track = createElement("span", "md3p-data-chart-track");
      const bar = createElement("span", "md3p-data-chart-bar");
      bar.style.width = Math.max(0, Math.min(100, point.value / maxValue * 100)).toFixed(2) + "%";
      bar.style.backgroundColor = point.color;
      bar.setAttribute("aria-hidden", "true");
      track.append(bar);
      const digits = Math.abs(point.value % 1) > 1e-3 ? 1 : 0;
      const valueLabel = new Intl.NumberFormat(void 0, { maximumFractionDigits: digits }).format(point.value);
      trackRow.append(track, createElement("span", "md3p-data-chart-value", valueLabel));
      tracks.append(trackRow);
    });
    row.append(tracks);
    rows.append(row);
  });
  output.append(rows);
  return output;
}
export {
  renderProfileChart
};
