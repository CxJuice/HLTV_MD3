import { safeProfileHref } from "../profile/model.js";
import { sourceHref, sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
function buildSkinReleaseCard(source) {
  const href = safeProfileHref(source?.getAttribute("href") || sourceHref(source));
  const title = sourceText(source, [".newest-release-name", ".text-ellipsis"]) || "";
  if (!source || !href || !title) return null;
  const card = dataAnchor(href, "md3s-release-card");
  const image = sourceImage(source, ".newest-release-image img, img", 280);
  if (image) appendDataImage(card, image, "md3s-release-image", title);
  card.append(createElement("strong", "md3s-release-title", title));
  const date = sourceText(source, [".drops-date", ".release-date"]);
  if (date) card.append(createElement("span", "md3s-release-date", date));
  return card;
}
export {
  buildSkinReleaseCard
};
