import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendResultMapImage } from "../media/map-art.js";
function buildResultMapLinks(source) {
  const maps = createElement("nav", "md3ms-map-links");
  maps.setAttribute("aria-label", "Match maps");
  // HLTV pads the last row of a series with empty .stats-match-map cells.
  source.querySelectorAll(".stats-match-map[href]").forEach((native) => {
    const item = dataAnchor(native.getAttribute("href"), "md3ms-map");
    if (!native.classList.contains("inactive")) item.setAttribute("aria-current", "page");
    const name = sourceText(native, [".dynamic-map-name-full"]);
    const image = sourceImage(native, ".stats-match-map-img", 360);
    if (image) appendResultMapImage(item, image, image, "md3ms-map-image", "");
    const copy = createElement("span", "md3ms-map-copy");
    copy.append(createElement("strong", "", name), createElement("span", "", sourceText(native, [".stats-match-map-result-score"])));
    item.append(copy);
    maps.append(item);
  });
  if (maps.childElementCount) maps.style.setProperty("--map-count", String(maps.childElementCount));
  return maps;
}
export {
  buildResultMapLinks
};
