import { safeProfileHref } from "../profile/model.js";
import { sourceHref, sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
function buildSkinCategoryCard(source) {
  const href = safeProfileHref(source?.getAttribute("href") || sourceHref(source));
  const title = sourceText(source, [".quick-link-title", ".quick-link-category"]) || "";
  if (!source || !href || !title) return null;
  const card = dataAnchor(href, "md3s-category-card");
  const image = sourceImage(source, ".quick-link-img-container img, img", 440);
  if (image) appendDataImage(card, image, "md3s-category-image", title);
  const copy = createElement("span", "md3s-category-copy");
  copy.append(createElement("strong", "md3s-category-title", title));
  const count = sourceText(source, [".category-count"]);
  const description = sourceText(source, [".quick-link-description"]);
  if (count) copy.append(createElement("span", "md3s-category-count", count));
  if (description) copy.append(createElement("span", "md3s-category-description", description));
  card.append(copy);
  return card;
}
export {
  buildSkinCategoryCard
};
