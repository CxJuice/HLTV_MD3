import { createNativeButton } from "../../actions/native-button.js";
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
  const datasets = Array.isArray(chart?.data?.datasets) ? chart.data.datasets : [];
  const labels = Array.isArray(chart?.data?.labels) ? chart.data.labels.map((label) => String(label ?? "")) : [];
  if (!datasets.length || !labels.length || !["bar", "line"].includes(chart.type)) return null;
  const parsing = chart.data.parsing || {};
  const positions = new Map(labels.map((label, index) => [label, index]));
  const series = datasets.map((dataset) => {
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
      const position = labelValue && labelValue !== labels[index] ? positions.get(labelValue) : index;
      const rawValue = [xValue, yValue, object?.value, object?.y, entry].find((value2) => value2 !== void 0 && value2 !== null && String(value2).trim() !== "" && Number.isFinite(Number(value2)));
      const value = Number(rawValue);
      if (position != null && position < labels.length && Number.isFinite(value)) byCategory.set(position, { value, color: colorAt(index) });
    });
    return { label: String(dataset.label || "Value"), byCategory, color: colorAt(0) };
  });
  const categories = labels;
  let minimum = 0, maximum = 0;
  for (const item of series) for (const { value } of item.byCategory.values()) {
    minimum = Math.min(minimum, value);
    maximum = Math.max(maximum, value);
  }
  const range = maximum - minimum || 1;
  const number = new Intl.NumberFormat(undefined, { maximumSignificantDigits: 8 });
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
  const batchSize = Math.max(1, Math.min(48, Math.floor(300 / series.length)));
  const appendRows = (start) => {
    const end = Math.min(start + batchSize, categories.length);
    categories.slice(start, end).forEach((category, offset) => {
      const row = createElement("div", "md3p-data-chart-row");
      row.append(createElement("span", "md3p-data-chart-category", category));
      const tracks = createElement("div", "md3p-data-chart-series");
      series.forEach((item) => {
        const point = item.byCategory.get(start + offset);
        const value = point?.value ?? 0;
        const trackRow = createElement("div", "md3p-data-chart-series-row");
        const track = createElement("span", "md3p-data-chart-track");
        const bar = createElement("span", "md3p-data-chart-bar");
        bar.style.width = (Math.abs(value) / range * 100).toFixed(2) + "%";
        bar.style.marginInlineStart = ((Math.min(0, value) - minimum) / range * 100).toFixed(2) + "%";
        bar.style.backgroundColor = point?.color || item.color;
        bar.setAttribute("aria-hidden", "true");
        track.append(bar);
        const valueLabel = point ? number.format(value) : "—";
        trackRow.setAttribute("aria-label", item.label + ": " + valueLabel);
        trackRow.append(track, createElement("span", "md3p-data-chart-value", valueLabel));
        tracks.append(trackRow);
      });
      row.append(tracks);
      rows.append(row);
    });
    return end;
  };
  output.append(rows);
  let cursor = appendRows(0);
  if (cursor < categories.length) {
    const more = createNativeButton({ className: "md3p-data-more", label: "Show more rows" });
    const count = createElement("output", "md3p-chart-count");
    const update = () => { count.textContent = cursor + " / " + categories.length; };
    update();
    more.addEventListener("click", () => {
      const start = cursor;
      cursor = appendRows(start);
      update();
      if (cursor === categories.length) {
        if (more.matches(":focus-visible")) {
          rows.children[start].tabIndex = -1;
          rows.children[start].focus();
        }
        more.hidden = true;
      }
    });
    output.append(count, more);
  }
  return output;
}
export {
  renderProfileChart
};
