import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
function buildStatsWeaponChart(source) {
  const chartSource = source?.querySelector(".graph[data-chartjs-config]");
  if (!chartSource) return null;
  let config;
  try {
    config = JSON.parse(chartSource.getAttribute("data-chartjs-config") || "{}");
  } catch (_) {
    return null;
  }
  const labels = config?.data?.labels;
  const values = config?.data?.datasets?.[0]?.data;
  const colors = config?.data?.datasets?.[0]?.backgroundColor;
  if (!Array.isArray(labels) || !Array.isArray(values) || !values.length) return null;
  const section = createCard({ tag: "section", className: "md3s-chart-card", label: void 0 });
  const headings = Array.from(source.querySelectorAll(".standard-headline"));
  const heading = headings.at(-1)?.textContent?.replace(/\s+/g, " ").trim() || "Top weapons";
  section.append(createElement("h2", "md3s-section-title", heading));
  const body = createElement("div", "md3s-chart-body");
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 220 220");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Weapon usage breakdown");
  const total = values.reduce((sum, value) => sum + (Number(value) || 0), 0);
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const base = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  base.setAttribute("cx", "110");
  base.setAttribute("cy", "110");
  base.setAttribute("r", String(radius));
  base.setAttribute("fill", "none");
  base.setAttribute("stroke", "var(--md-sys-color-surface-container-high)");
  base.setAttribute("stroke-width", "28");
  svg.append(base);
  let offset = 0;
  labels.forEach((label, index) => {
    const value = Number(values[index]) || 0;
    if (!value || !total) return;
    const length = circumference * value / total;
    const segment = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    segment.setAttribute("cx", "110");
    segment.setAttribute("cy", "110");
    segment.setAttribute("r", String(radius));
    segment.setAttribute("fill", "none");
    segment.setAttribute("stroke", Array.isArray(colors) ? colors[index % colors.length] : "var(--md-sys-color-primary)");
    segment.setAttribute("stroke-width", "28");
    segment.setAttribute("stroke-dasharray", length + " " + (circumference - length));
    segment.setAttribute("stroke-dashoffset", String(-offset));
    segment.setAttribute("transform", "rotate(-90 110 110)");
    svg.append(segment);
    offset += length;
  });
  body.append(svg);
  const legend = createElement("div", "md3s-chart-legend");
  labels.forEach((label, index) => {
    const row = createElement("div", "md3s-chart-legend-row");
    const swatch = createElement("span", "md3s-chart-swatch");
    swatch.style.backgroundColor = Array.isArray(colors) ? colors[index % colors.length] : "var(--md-sys-color-primary)";
    row.append(swatch, createElement("span", "md3s-chart-label", label.replace(/^de_/, "").replace(/_/g, " ")));
    const value = values[index];
    row.append(createElement("strong", "", value != null && String(value).trim() && Number.isFinite(Number(value)) ? Number(value).toLocaleString() : "—"));
    legend.append(row);
  });
  body.append(legend);
  section.append(body);
  return section;
}
export {
  buildStatsWeaponChart
};
