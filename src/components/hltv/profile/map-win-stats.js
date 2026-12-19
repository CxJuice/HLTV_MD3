import { createElement } from "../../foundation/element.js";
import { sourceImage } from "../../../data/source.js";
import { createCard } from "../../containment/card.js";
import { appendDataImage } from "../../media/image.js";
function buildProfileMapWinStats(source) {
  const rows = Array.from(source?.querySelectorAll(".map-statistics-row") || []);
  if (!rows.length) return null;
  const grid = createElement("div", "md3p-map-stats-grid");
  grid.setAttribute("role", "list");
  rows.forEach((sourceRow) => {
    const nameSource = sourceRow.querySelector(".map-statistics-row-map-mapname");
    const name = nameSource?.textContent.replace(/\s+/g, " ").trim() || "";
    const mapImage = sourceImage(sourceRow.querySelector(".map-statistics-row-map img"), null, 480);
    const sourceValue = sourceRow.querySelector(".map-statistics-row-win-percentage")?.textContent || "";
    const value = sourceValue.match(/\d+(?:\.\d+)?%/)?.[0] || "";
    const pick = sourceRow.querySelector(".pickban")?.textContent.replace(/\s+/g, " ").trim() || "";
    if (!name || !value) return;
    const card = createCard({ tag: "article", className: "md3p-map-stat-card", label: void 0 });
    card.setAttribute("role", "listitem");
    card.setAttribute("aria-label", `${name}: ${value} map win rate${pick ? `, ${pick}` : ""}`);
    const art = createElement("span", "md3p-map-stat-art");
    if (mapImage) appendDataImage(art, mapImage, "md3p-map-stat-image", "");
    art.setAttribute("aria-hidden", "true");
    const header = createElement("span", "md3p-map-stat-header");
    header.append(createElement("strong", "md3p-map-stat-name", name));
    if (pick) header.append(createElement("span", "md3p-map-stat-pick", pick));
    const percent = createElement("strong", "md3p-map-stat-value", value);
    const numericValue = Math.max(0, Math.min(100, Number.parseFloat(value) || 0));
    const meter = createElement("span", "md3p-map-stat-meter");
    meter.setAttribute("role", "progressbar");
    meter.setAttribute("aria-label", `${name} win rate`);
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", "100");
    meter.setAttribute("aria-valuenow", String(Math.round(numericValue * 10) / 10));
    const fill = createElement("span", "md3p-map-stat-fill");
    fill.style.width = `${numericValue}%`;
    meter.append(fill);
    card.append(art, header, meter, percent);
    grid.append(card);
  });
  return grid.childElementCount ? grid : null;
}
export {
  buildProfileMapWinStats
};
