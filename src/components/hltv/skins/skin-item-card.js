import { safeProfileHref } from "../profile/model.js";
import { sourceHref, sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildSkinItemCard(source, { includeChange = false } = {}) {
  const href = safeProfileHref(source?.getAttribute("href") || sourceHref(source));
  const name = sourceText(source, [".popular-item-name", ".text-ellipsis"]) || source.getAttribute("aria-label") || "";
  if (!source || !href || !name) return null;
  const card = dataAnchor(href, "md3s-item-card");
  const art = createElement("span", "md3s-item-art");
  const image = sourceImage(source, ".popular-item-img, .skin-img-container img, img", 360);
  if (image) appendDataImage(art, image, "md3s-item-image", name);
  card.append(art);
  const copy = createElement("span", "md3s-item-copy");
  copy.append(createElement("strong", "md3s-item-name", name));
  const price = sourceText(source, [".popular-item-price", ".skin-price", ".price"]);
  if (price) copy.append(createElement("span", "md3s-item-price", price));
  const metadata = createElement("span", "md3s-item-meta");
  const rarity = sourceText(source, [".skinbox:not(.skinbox-pro)", ".popular-item-rarity", ".rarity"]);
  const ownership = sourceText(source, [".skinbox-pro", ".popular-item-ownership", ".ownership"]);
  if (rarity) metadata.append(createElement("span", "md3s-item-rarity", rarity));
  if (ownership) metadata.append(createElement("span", "md3s-item-ownership", ownership));
  if (includeChange) {
    const change = sourceText(source, [".popular-item-change", ".price-change", ".change-percentage", ".price-change-percent"]);
    if (change) metadata.append(createElement("span", "md3s-item-change", change));
  }
  if (metadata.childElementCount) copy.append(metadata);
  card.append(copy);
  return card;
}
export {
  buildSkinItemCard
};

export function buildSkinGrid(items, { includeChange = false, limit = items.length } = {}) {
  const grid = createElement("div", includeChange ? "md3s-item-grid md3s-movers-grid" : "md3s-item-grid");
  const count = Math.min(items.length, limit);
  for (let i = 0; i < count; i++) {
    const card = buildSkinItemCard(items[i], { includeChange });
    if (card) grid.append(card);
  }
  return grid;
}
