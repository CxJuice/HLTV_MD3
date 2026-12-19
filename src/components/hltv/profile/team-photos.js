import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "./model.js";

function buildTeamPhotos(source, title) {
  const card = createCard({ className: "md3p-data-card md3p-data-card-wide md3p-team-photo-card" });
  card.append(createElement("h3", "md3p-data-heading", title || "Team photos"));
  const grid = createElement("div", "md3p-team-photo-grid");
  source.querySelectorAll('.team-gallery a[href],.gallery-grid a[href]').forEach((photo, index) => {
    const href = safeProfileHref(photo.getAttribute("href"));
    const image = sourceImage(photo);
    if (!href || !image) return;
    const link = dataAnchor(href, "md3p-team-photo-link");
    appendDataImage(link, image, "md3p-team-photo-image", image.alt || `${title || "Team photo"} ${index + 1}`);
    grid.append(link);
  });
  card.append(grid);
  source.querySelectorAll('a[href]').forEach((link) => {
    if (link.closest(".team-gallery,.gallery-grid")) return;
    const href = safeProfileHref(link.getAttribute("href"));
    if (href && link.textContent.trim()) card.append(dataAnchor(href, "md3p-team-photo-footer", link.textContent.trim()));
  });
  return card;
}
export { buildTeamPhotos };
