import { createElement } from "../../foundation/element.js";
import { formatNumber } from "../../../data/format.js";
import { createSvgElement } from "../../foundation/svg.js";
import { pointLabel, resultChartTable } from "./data-table.js";
import { createButton } from "../../actions/button.js";
import { PageResizeObserver, pageFrame } from "../../../core/resources.js";
function resultPlot(model) {
  const figure = createElement("figure", "md3c-chart");
  figure.dataset.chartKind = model.kind || "line";
  figure.dataset.chartId = model.id || "";
  figure.dataset.pointCount = String(model.series.reduce((sum, series) => sum + series.points.length, 0));
  const legend = createElement("figcaption", "md3c-legend");
  (model.legend || model.series).forEach((series, index) => {
    const item = createElement("span", "md3c-legend-item", series.name);
    item.style.setProperty("--md3c-series", series.color || (index ? "var(--md-sys-color-tertiary)" : "var(--md-sys-color-primary)"));
    legend.append(item);
  });
  const host = createElement("div", "md3c-plot");
  const output = createElement("output", "md3c-chart-readout");
  output.setAttribute("aria-live", "polite");
  const labels = model.labels || Array.from({ length: Math.max(...model.series.map(item => item.points.length)) },
    (_, index) => model.series.find(item => item.points[index]?.label)?.points[index].label || String(index + 1));
  let selected = 0;
  const read = (index) => {
    selected = Math.max(0, Math.min(labels.length - 1, index));
    output.textContent = [labels[selected], ...model.series.map((series) => series.name + " " + pointLabel(series.points[selected], series.format))].join(" · ");
    const detail = model.series[0].points[selected]?.detail;
    if (detail) output.textContent += " — " + detail;
  };
  const draw = () => {
    const width = Math.max(260, Math.floor(host.getBoundingClientRect().width));
    const horizontal = model.kind === "hbar";
    const pad = { left: horizontal ? Math.min(112, width * 0.29) : 54, right: horizontal ? 56 : 22, top: 20, bottom: horizontal && model.hideAxis ? 12 : 38 };
    const height = horizontal ? labels.length * (model.compact ? 29 : 34) + pad.top + pad.bottom : width < 500 ? 252 : 300;
    const plotWidth = Math.max(80, width - pad.left - pad.right), plotHeight = height - pad.top - pad.bottom;
    const allValues = model.series.flatMap((series) => series.points.map((point) => point?.value)).filter(Number.isFinite);
    let lower = model.min ?? Math.min(0, ...allValues);
    let upper = model.max ?? Math.max(0, ...allValues) * 1.12;
    if (upper <= lower) upper = lower + 1;
    let tickCount = 4;
    if (horizontal && !model.hideAxis || model.axisFormat === "money") {
      const raw = Math.max((upper - lower) / 4, 1e-5), power = 10 ** Math.floor(Math.log10(raw));
      const step = ([1, 2, 2.5, 5, 10].find((value) => value >= raw / power) || 10) * power;
      lower = Math.floor(lower / step) * step;
      upper = Math.ceil(upper / step) * step;
      tickCount = Math.round((upper - lower) / step);
    }
    const range = upper - lower || 1;
    const svg = createSvgElement("svg", { viewBox: `0 0 ${width} ${height}`, width, height, tabindex: 0, role: "group", "aria-label": model.title + ". Use left and right arrows to inspect values." });
    svg.append(createSvgElement("title", {}, model.title));
    const axisValue = (value) => model.axisFormat === "money" ? (value / 1e3).toFixed(0) + "k" : ["percent", "swing"].includes(model.axisFormat) ? (value * 100).toFixed(0) + "%" : value.toFixed(1);
    const position = (value) => horizontal ? pad.left + (value - lower) / range * plotWidth : pad.top + (upper - value) / range * plotHeight;
    for (let index = 0; index <= tickCount; index++) {
      if (horizontal && model.hideAxis) break;
      const value = lower + range * index / tickCount;
      if (horizontal) {
        const x = position(value);
        svg.append(createSvgElement("line", { x1: x, x2: x, y1: pad.top, y2: height - pad.bottom, class: "md3c-grid-line" }));
        svg.append(createSvgElement("text", { x, y: height - 12, "text-anchor": "middle", class: "md3c-axis" }, axisValue(value)));
      } else {
        const y = position(value);
        svg.append(createSvgElement("line", { x1: pad.left, x2: width - pad.right, y1: y, y2: y, class: "md3c-grid-line" }));
        svg.append(createSvgElement("text", { x: pad.left - 9, y: y + 4, "text-anchor": "end", class: "md3c-axis" }, axisValue(value)));
      }
    }
    model.series.forEach((series, seriesIndex) => {
      const color = series.color || (seriesIndex ? "var(--md-sys-color-tertiary)" : "var(--md-sys-color-primary)");
      const coordinates = series.points.map((point, index) => {
        const x = pad.left + (labels.length === 1 ? plotWidth / 2 : index * plotWidth / (labels.length - 1));
        return Number.isFinite(point?.value) ? [x, position(point.value)] : null;
      });
      if (!horizontal && model.kind !== "bar") {
        let segment = [];
        for (const point of [...coordinates, null]) {
          if (point) segment.push(point.join(","));
          else if (segment.length) {
            svg.append(createSvgElement("polyline", { points: segment.join(" "), fill: "none", stroke: color, "stroke-width": 2.5, "stroke-linejoin": "round" }));
            segment = [];
          }
        }
      }
      series.points.forEach((point, index) => {
        if (!coordinates[index]) return;
        let mark;
        if (horizontal) {
          const row = plotHeight / labels.length, y = pad.top + row * index + row / 2;
          svg.append(createSvgElement("text", { x: pad.left - 10, y: y + 4, "text-anchor": "end", class: "md3c-label" }, labels[index]));
          svg.append(createSvgElement("rect", { x: pad.left, y: y - 6, width: plotWidth, height: 12, rx: 4, fill: "var(--md-sys-color-surface-container-highest)" }));
          mark = createSvgElement("rect", { x: Math.min(position(0), position(point.value)), y: y - 6, width: Math.max(1, Math.abs(position(point.value) - position(0))), height: 12, rx: 4, fill: point.color || color, class: "md3c-mark" });
          svg.append(createSvgElement("text", { x: width - pad.right + 10, y: y + 4, class: "md3c-value md3ms-bar-value" }, point.display ?? formatNumber(point.value, series.format)));
        } else if (model.kind === "bar") {
          const slot = plotWidth / labels.length, x = pad.left + slot * index + slot * 0.18;
          mark = createSvgElement("rect", { x, y: Math.min(position(0), position(point.value)), width: slot * 0.64, height: Math.max(1, Math.abs(position(point.value) - position(0))), rx: 3, fill: point.value < 0 ? "var(--md-sys-color-error)" : color, class: "md3c-mark" });
        } else {
          mark = createSvgElement("circle", { cx: coordinates[index][0], cy: coordinates[index][1], r: point.relevant === false ? 3 : 4.5, fill: color, opacity: point.relevant === false ? 0.4 : 1, class: "md3c-mark" });
        }
        mark.dataset.value = String(point.value);
        mark.dataset.index = String(index);
        mark.dataset.series = String(seriesIndex);
        mark.append(createSvgElement("title", {}, labels[index] + " · " + series.name + " " + (point.display ?? formatNumber(point.value, series.format)) + (point.detail ? " — " + point.detail : "")));
        mark.addEventListener("pointerenter", () => read(index));
        mark.addEventListener("click", () => {
          read(index);
          model.onSelect?.(index);
        });
        svg.append(mark);
      });
    });
    (model.references || []).forEach((reference) => {
      const p = position(reference.value);
      const line = horizontal ? createSvgElement("line", { x1: p, x2: p, y1: pad.top, y2: height - pad.bottom, class: "md3c-reference" }) : createSvgElement("line", { x1: pad.left, x2: width - pad.right, y1: p, y2: p, class: "md3c-reference" });
      line.dataset.value = reference.value;
      line.setAttribute("pointer-events", "none");
      svg.append(line);
      svg.append(createSvgElement("text", horizontal ? { x: p, y: 13, "text-anchor": "middle", class: "md3c-axis md3c-reference-label" } : { x: width - pad.right - 2, y: p - 5, "text-anchor": "end", class: "md3c-axis" }, reference.label));
    });
    if (!horizontal) {
      const every = Math.max(1, Math.ceil(labels.length / (width < 500 ? 6 : 14)));
      labels.forEach((label, index) => {
        if (index % every && index !== labels.length - 1) return;
        const x = pad.left + (model.kind === "bar" ? (index + 0.5) * plotWidth / labels.length : labels.length === 1 ? plotWidth / 2 : index * plotWidth / (labels.length - 1));
        svg.append(createSvgElement("text", { x, y: height - 14, "text-anchor": "middle", class: "md3c-axis" }, label.replace(/^Round /, "R").replace(/^Event /, "E")));
      });
    }
    svg.addEventListener("keydown", (event) => {
      if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
        event.preventDefault();
        read(event.key === "Home" ? 0 : event.key === "End" ? labels.length - 1 : selected + (event.key === "ArrowRight" ? 1 : -1));
      }
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        model.onSelect?.(selected);
      }
    });
    host.replaceChildren(svg);
  };
  figure.append(legend, host, output);
  if (!model.compact) {
    const table = resultChartTable(labels, model.series);
    table.hidden = true;
    const action = createButton({ variant: "text", label: "View chart data", className: "md3-result-action md3c-data-toggle", onClick: () => {
      table.hidden = !table.hidden;
      action.textContent = table.hidden ? "View chart data" : "Hide chart data";
      action.setAttribute("aria-expanded", String(!table.hidden));
    }, href: void 0 });
    action.setAttribute("aria-expanded", "false");
    figure.append(action, table);
  }
  const observer = new PageResizeObserver(draw);
  observer.observe(host);
  figure.addEventListener("md3-chart-dispose", () => observer.disconnect(), { once: true });
  pageFrame(draw);
  read(0);
  return figure;
}
export {
  resultPlot
};
