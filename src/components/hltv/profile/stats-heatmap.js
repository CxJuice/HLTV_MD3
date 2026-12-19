import { sourceImage } from "../../../data/source.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function renderStatsHeatmap(source) {
  const host = source.matches(".heatmap-holder") ? source : source.closest(".heatmap-holder") || source;
  const mapSource = host.querySelector("img.heatmap-picture");
  const canvas = host.querySelector("canvas.heatmap-canvas");
  const map = mapSource ? sourceImage(mapSource, null, 900) : null;
  if (!map?.src) return null;
  const figure = createElement("figure", "md3p-data-heatmap");
  const visual = createElement("div", "md3p-data-heatmap-visual");
  const width = Math.max(1, Math.min(2400, Math.round(Number(canvas?.width) || map.width || 576)));
  const height = Math.max(1, Math.min(2400, Math.round(Number(canvas?.height) || map.height || 408)));
  visual.style.aspectRatio = `${width} / ${height}`;
  visual.style.maxWidth = Math.max(1, Math.min(width, map.width || width)) + "px";
  visual.setAttribute("role", "img");
  const title = source.closest(".stats-match-heatmap")?.querySelector("h1")?.textContent.replace(/\s+/g, " ").trim() || "Map kill heatmap";
  const count = source.closest(".stats-match-heatmap")?.querySelector(".right")?.textContent.replace(/\s+/g, " ").trim() || "";
  visual.setAttribute("aria-label", [title, count].filter(Boolean).join(". "));
  const base = appendDataImage(visual, map, "md3p-data-heatmap-map", "");
  if (base) base.setAttribute("aria-hidden", "true");
  if (canvas && canvas.width > 0 && canvas.height > 0 && canvas.width <= 2400 && canvas.height <= 2400) {
    try {
      const rendered = canvas.toDataURL("image/png");
      if (/^data:image\/png;base64,/.test(rendered) && rendered.length <= 8e6) {
        const overlay = createElement("img", "md3p-data-heatmap-points");
        overlay.src = rendered;
        overlay.alt = "";
        overlay.loading = "lazy";
        overlay.decoding = "async";
        overlay.setAttribute("aria-hidden", "true");
        visual.append(overlay);
      }
    } catch (_) {
    }
  }
  figure.append(visual);
  return figure;
}
export {
  renderStatsHeatmap
};
