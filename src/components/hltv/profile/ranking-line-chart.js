import { createElement } from "../../foundation/element.js";
import { createTable, createTableCell } from '../../collections/table.js';
function renderProfileRankingLineChart(chart, { datasetLabels = false, dataTable = true, label = 'Team ranking history' } = {}) {
  const datasets = Array.isArray(chart?.data?.datasets) ? datasetLabels ? chart.data.datasets : chart.data.datasets.slice(0, 2) : [];
  const labels = Array.isArray(chart?.data?.labels) ? chart.data.labels : [];
  const series = datasets.map((dataset, index) => {
    const candidate = Array.isArray(dataset.borderColor) ? dataset.borderColor[0] : dataset.borderColor;
    return {
      label: datasetLabels ? String(dataset.label || 'Ranking') : index === 0 ? "HLTV ranking" : "Valve ranking",
      color: datasetLabels && typeof candidate === "string" && /^#[0-9a-f]{3,8}$/i.test(candidate)
        ? candidate : index === 0 ? "var(--md3p-hltv-series,#2d6da3)" : "var(--md3p-valve-series,#e48717)",
      points: Array.isArray(dataset.data) ? dataset.data : []
    };
  }).filter((item) => item.points.length);
  if (!series.length) return null;
  const longest = Math.max(...series.map((item) => item.points.length));
  const output = createElement("div", "md3p-data-chart md3p-ranking-chart");
  output.setAttribute("role", "group");
  output.setAttribute("aria-label", label);
  const legend = createElement("div", "md3p-ranking-legend");
  series.forEach((item) => {
    const entry = createElement("span", "md3p-ranking-legend-item");
    const swatch = createElement("span", "md3p-ranking-legend-swatch");
    swatch.style.backgroundColor = item.color;
    swatch.setAttribute("aria-hidden", "true");
    entry.append(swatch, createElement("span", "", item.label));
    legend.append(entry);
  });
  output.append(legend);
  const svg = rankingPlot(series, labels, longest, chart?.options?.scales?.y || {}, label, datasetLabels);
  if (dataTable) {
    const plot = createElement('div', 'md3p-ranking-plot');
    if (datasetLabels) {
      plot.tabIndex = 0;
      plot.setAttribute('role', 'region');
      plot.setAttribute('aria-label', label + ' — scroll horizontally');
    }
    plot.append(svg); output.append(plot);
  } else output.append(svg);
  if (dataTable) output.append(rankingTable(series, labels, longest, label));
  return output;
}
function rankingValue(point) {
  const raw = point && typeof point === "object" ? point.value ?? point.y : point;
  return Number.isFinite(Number(raw)) && Number(raw) >= 1 ? raw : null;
}
// Ranks are equally spaced by observation index. Use the harmonic mean of
// adjacent changes, with a horizontal tangent at turns and on plateaus.
function rankTangent(before, after) {
  if (before * after <= 0) return 0;
  return 2 * before * after / (before + after);
}
function rankingPath(points) {
  let path = "";
  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    if (!point) continue;
    const previous = points[i - 1];
    const next = points[i + 1];
    if (!previous) {
      path += `M${point.x},${point.y}`;
      // A zero-length stroke with round caps keeps an isolated rank visible.
      if (!next) path += "h0";
      continue;
    }
    const before = points[i - 2];
    const step = (point.x - previous.x) / 3;
    const delta = point.y - previous.y;
    const start = before ? rankTangent(previous.y - before.y, delta) : delta;
    const end = next ? rankTangent(delta, next.y - point.y) : delta;
    path += `C${previous.x + step},${previous.y + start / 3} ${point.x - step},${point.y - end / 3} ${point.x},${point.y}`;
  }
  return path;
}
function rankingPlot(series, labels, longest, axis, label, datasetLabels) {
  let minimum = Number.isFinite(Number(axis.min)) ? Math.max(1, Number(axis.min)) : 1;
  let maximum = Number.isFinite(Number(axis.max)) && Number(axis.max) > minimum ? Number(axis.max) : Math.max(200, minimum + 1);
  const namespace = "http://www.w3.org/2000/svg";
  const svgNode = (tag, attributes, text) => {
    const element = document.createElementNS(namespace, tag);
    Object.entries(attributes || {}).forEach(([name, value]) => element.setAttribute(name, String(value)));
    if (text !== void 0) element.textContent = String(text);
    return element;
  };
  const single = longest === 1;
  if (single && !datasetLabels) {
    const ranks = series.map(item => Number(rankingValue(item.points[0]))).filter(rank => rank > 0);
    if (ranks.length) {
      const best = Math.min(...ranks);
      const worst = Math.max(...ranks);
      const step = [1, 2, 5, 10, 20, 50, 100].find(n => n * 3 >= worst - best) || Math.ceil((worst - best) / 3);
      minimum = Math.max(1, Math.round((best + worst) / (2 * step) - 2) * step);
      maximum = minimum + 4 * step;
    }
  }
  const svg = svgNode("svg", {
    class: "md3p-ranking-chart-svg", role: "img",
    "aria-label": datasetLabels ? label : "HLTV and Valve ranking history over time",
    focusable: "false"
  });
  svg.append(svgNode("title", {}, label));
  // Keep the scrollable player history at its original aspect ratio.
  let plot = svg;
  if (datasetLabels) {
    svg.setAttribute("viewBox", "0 0 900 280");
    plot = svgNode("svg", { x: 44, y: 18, width: 838, height: 224, overflow: "visible" });
    svg.append(plot);
  }
  // Only the paths scale with the plot. Axis labels and markers stay in CSS pixels.
  const xAt = index => single ? 50 : 100 * index / (longest - 1);
  const yAt = value => 100 * (axis.reverse === false ? maximum - value : value - minimum) / (maximum - minimum);
  const ticks = Array.from({ length: 5 }, (_, index) => Math.round(minimum + (maximum - minimum) * index / 4));
  for (const value of new Set(ticks)) {
    const y = yAt(value) + "%";
    plot.append(
      svgNode("line", { class: "md3p-ranking-chart-grid", x1: 0, y1: y, x2: "100%", y2: y }),
      svgNode("text", { class: "md3p-ranking-chart-axis", x: -9, y, dy: 4, "text-anchor": "end" }, "#" + value)
    );
  }
  const count = Math.min(datasetLabels ? 6 : 5, longest);
  for (let i = 0; i < count; i++) {
    const index = Math.round(i * (longest - 1) / Math.max(1, count - 1));
    const date = String(series[0].points[index]?.category || labels[index] || "").trim();
    if (!date) continue;
    const optional = count >= 5 && (i === 1 || i === count - 2);
    plot.append(svgNode("text", {
      class: "md3p-ranking-chart-axis" + (optional ? " is-intermediate" : ""),
      x: xAt(index) + "%", y: "100%", dy: 22,
      "text-anchor": single ? "middle" : !i ? "start" : i === count - 1 ? "end" : "middle"
    }, date));
  }
  if (single) {
    plot.append(svgNode("line", { class: "md3p-ranking-guide", x1: "50%", x2: "50%", y1: 0, y2: "100%" }));
  }
  const lines = svgNode("svg", { viewBox: "0 0 100 100", preserveAspectRatio: "none", overflow: "visible" });
  plot.append(lines);
  series.forEach((item, seriesIndex) => {
    const points = item.points.map((entry, index) => {
      const value = Number(rankingValue(entry));
      if (value < minimum || value > maximum) return null;
      return { x: xAt(index), y: yAt(value), value };
    });
    const lastPoint = points.findLast(Boolean);
    if (!lastPoint) return;
    if (!single) lines.append(svgNode("path", { class: "md3p-ranking-line", d: rankingPath(points), stroke: item.color }));
    const cx = lastPoint.x + "%";
    const cy = lastPoint.y + "%";
    if (single && !datasetLabels) {
      plot.append(
        svgNode("circle", { cx, cy, r: 11, fill: item.color, opacity: 0.14 }),
        svgNode("text", {
          class: "md3p-ranking-point-label", x: cx, y: cy, dy: 4, dx: seriesIndex ? 16 : -16,
          "text-anchor": seriesIndex ? "start" : "end"
        }, "#" + lastPoint.value)
      );
    }
    const tied = single && !seriesIndex && lastPoint.value === Number(rankingValue(series[1]?.points[0]));
    plot.append(svgNode("circle", { class: "md3p-ranking-current-point", cx, cy, r: tied ? 9 : single ? 6 : 4, fill: item.color }));
  });
  return svg;
}
function rankingTable(series, labels, longest, label) {
  const details = createElement('details', 'md3p-ranking-data');
  details.append(createElement('summary', '', 'View ranking data'));
  const scroll = createElement('div', 'md3p-ranking-data-scroll');
  scroll.tabIndex = 0; scroll.setAttribute('role', 'region'); scroll.setAttribute('aria-label', label + ' data');
  details.addEventListener('toggle', () => {
    if (!details.open || scroll.childElementCount) return;
    const table = createTable({ caption: label });
    const head = createElement('thead'); const header = createElement('tr');
    for (const name of ['Date', 'Team', 'Ranking']) header.append(createTableCell({ tag: 'th', label: name, scope: 'col' }));
    head.append(header); const body = createElement('tbody');
    for (let index = 0; index < longest; index++) for (const item of series) {
      const point = item.points[index];
      const raw = rankingValue(point);
      if (raw == null) continue;
      const row = createElement('tr');
      row.append(createTableCell({ label: String(point?.category || labels[index] || index + 1) }), createTableCell({ label: item.label }), createTableCell({ label: '#' + raw }));
      body.append(row);
    }
    table.append(head, body); scroll.append(table);
  });
  details.append(scroll);
  return details;
}
export {
  renderProfileRankingLineChart
};
