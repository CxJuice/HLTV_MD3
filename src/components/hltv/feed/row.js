import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { createEditorialMedia } from '../../media/editorial-media.js';
function buildDataRow(data, kind) {
  const row = dataAnchor(data.href, "md3n-row md3n-row-" + (kind || ""));
  if (kind === "activity") {
    row.title = data.title;
    row.dataset.category = data.category || "";
  }
  if (kind === "news" && data.featured) row.classList.add("is-featured");
  const rank = ["ranking", "player"].includes(kind) && data.description ? createElement("span", "md3n-row-rank", data.description) : null;
  if (rank) row.append(rank);
  if (kind === "news" && data.photo) {
    row.classList.add("has-photo");
    if (data.featured) {
      const media = createEditorialMedia(data.photo, { className: 'md3n-featured-news-media', imageClass: 'md3n-news-thumbnail', fit: 'cover' });
      row.append(media);
    } else appendDataImage(row, data.photo, "md3n-news-thumbnail", "");
  } else if (data.image) appendDataImage(row, data.image, "md3n-row-image", ["ranking", "player"].includes(kind) ? "" : void 0);
  const copy = createElement("span", "md3n-row-copy");
  copy.append(createElement("span", "md3n-row-title", data.title || "—"));
  if (data.description && !rank) copy.append(createElement("span", "md3n-row-description", data.description));
  row.append(copy);
  if (data.meta) {
    const meta = createElement("span", "md3n-row-meta");
    const newsParts = kind === "news" ? data.meta.match(/^(.*?\bago)\s*(?:[·•]\s*)?(\d[\d,.]*\s+comments?)$/i) : null;
    if (newsParts) {
      meta.classList.add("is-separated");
      meta.append(
        createElement("span", "md3n-row-meta-time", newsParts[1]),
        createElement("span", "md3n-row-meta-comments", newsParts[2])
      );
    } else {
      meta.textContent = data.meta;
    }
    row.append(meta);
  }
  return row;
}
export {
  buildDataRow
};
