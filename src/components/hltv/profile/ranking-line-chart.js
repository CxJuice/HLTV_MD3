import { createElement } from "../../foundation/element.js";
import { createTable, createTableCell } from '../../collections/table.js';
function renderProfileRankingLineChart(chart, { datasetLabels = false, dataTable = true, label = 'Team ranking history' } = {}) {
  const datasets = Array.isArray(chart?.data?.datasets) ? datasetLabels ? chart.data.datasets : chart.data.datasets.slice(0, 2) : [];
  const labels = Array.isArray(chart?.data?.labels) ? chart.data.labels : [];
  const axis = chart?.options?.scales?.y || {};
  const minimum = Number.isFinite(Number(axis.min)) ? Number(axis.min) : 1;
  const maximum = Number.isFinite(Number(axis.max)) && Number(axis.max) > minimum ? Number(axis.max) : 200;
  const series = datasets.map((dataset, index) => {
    const candidate = Array.isArray(dataset.borderColor) ? dataset.borderColor[0] : dataset.borderColor;
    return {
      label: datasetLabels ? String(dataset.label || 'Ranking') : index === 0 ? "HLTV ranking" : "Valve ranking",
      color: typeof candidate === "string" && /^#[0-9a-f]{3,8}$/i.test(candidate) ? candidate : index === 0 ? "#2d6da3" : "#e48717",
      points: Array.isArray(dataset.data) ? dataset.data : []
    };
  }).filter((item) => item.points.length);
  if (!series.length) return null;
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
  const namespace = "http://www.w3.org/2000/svg";
  const svgNode = (tag, attributes, text) => {
    const element = document.createElementNS(namespace, tag);
    Object.entries(attributes || {}).forEach(([name, value]) => element.setAttribute(name, String(value)));
    if (text !== void 0) element.textContent = String(text);
    return element;
  };
  const width = 900;
  const height = 280;
  const left = 44;
  const right = 18;
  const top = 18;
  const bottom = 38;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const svg = svgNode("svg", {
    class: "md3p-ranking-chart-svg",
    viewBox: `0 0 ${width} ${height}`,
    role: "img",
    "aria-label": datasetLabels ? label : "HLTV and Valve ranking history over time",
    focusable: "false"
  });
  svg.append(svgNode("title", {}, label));
  const ticks = Array.from({ length: 5 }, (_, index) => Math.round(minimum + (maximum - minimum) * index / 4));
  [...new Set(ticks)].forEach((value) => {
    const fraction = (value - minimum) / (maximum - minimum);
    const y = top + (axis.reverse === false ? 1 - fraction : fraction) * plotHeight;
    svg.append(
      svgNode("line", { class: "md3p-ranking-chart-grid", x1: left, y1: y.toFixed(2), x2: width - right, y2: y.toFixed(2) }),
      svgNode("text", { class: "md3p-ranking-chart-axis", x: left - 8, y: (y + 4).toFixed(2), "text-anchor": "end" }, `#${value}`)
    );
  });
  const longest = Math.max(...series.map((item) => item.points.length));
  const labelCount = Math.min(6, longest);
  const xIndexes = [...new Set(Array.from({ length: labelCount }, (_, index) => Math.round(index * Math.max(0, longest - 1) / Math.max(1, labelCount - 1))))];
  xIndexes.forEach((index) => {
    const sourcePoint = series[0].points[index];
    const label = String(sourcePoint?.category || labels[index] || "").trim();
    if (!label) return;
    const x = left + (longest <= 1 ? 0 : index / (longest - 1)) * plotWidth;
    svg.append(svgNode("text", {
      class: "md3p-ranking-chart-axis",
      x: x.toFixed(2),
      y: height - 9,
      "text-anchor": index === 0 ? "start" : index >= longest - 1 ? "end" : "middle"
    }, label));
  });
  series.forEach((item) => {
    let path = "";
    let isSegmentOpen = false;
    let lastPoint = null;
    item.points.forEach((entry, index) => {
      const rawValue = entry && typeof entry === "object" ? entry.value ?? entry.y : entry;
      const value = Number(rawValue);
      if (!Number.isFinite(value) || value < minimum || value > maximum) {
        isSegmentOpen = false;
        return;
      }
      const x = left + (longest <= 1 ? 0 : index / (longest - 1)) * plotWidth;
      const fraction = (value - minimum) / (maximum - minimum);
      const y = top + (axis.reverse === false ? 1 - fraction : fraction) * plotHeight;
      path += `${isSegmentOpen ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)} `;
      isSegmentOpen = true;
      lastPoint = { x, y, value };
    });
    if (!path) return;
    svg.append(svgNode("path", { class: "md3p-ranking-line", d: path.trim(), stroke: item.color }));
    if (lastPoint) svg.append(svgNode("circle", { class: "md3p-ranking-current-point", cx: lastPoint.x.toFixed(2), cy: lastPoint.y.toFixed(2), r: 4, fill: item.color }));
  });
  output.append(legend);
  if (dataTable) {
    const plot = createElement('div', 'md3p-ranking-plot');
    plot.tabIndex = 0; plot.setAttribute('role', 'region'); plot.setAttribute('aria-label', label + ' — scroll horizontally');
    plot.append(svg); output.append(plot);
  } else output.append(svg);
  if (dataTable) {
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
        const raw = point && typeof point === 'object' ? point.value ?? point.y : point;
        if (raw == null || raw === '' || !Number.isFinite(Number(raw)) || Number(raw) < 1) continue;
        const row = createElement('tr');
        row.append(createTableCell({ label: String(point?.category || labels[index] || index + 1) }), createTableCell({ label: item.label }), createTableCell({ label: '#' + raw }));
        body.append(row);
      }
      table.append(head, body); scroll.append(table);
    });
    details.append(scroll); output.append(details);
  }
  return output;
}
export {
  renderProfileRankingLineChart
};
