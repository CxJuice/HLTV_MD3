import { createEventSection } from "./event-section.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { createCard } from '../../containment/card.js';
function buildEventMapPool(source) {
  if (!source) return null;
  const section = createEventSection("Map pool", "md3ed-map-card");
  const grid = createElement("div", "md3ed-map-grid");
  source.querySelectorAll(".map-pool-map-holder").forEach((item) => {
    const name = sourceText(item, [".map-pool-map-name"]) || item.querySelector("img")?.alt;
    const image = sourceImage(item, "img", 450);
    if (!name || !image) return;
    const card = createCard({ tag: 'figure', className: 'md3ed-map-thumbnail' });
    const media = createElement('span', 'md3ed-map-media');
    appendDataImage(media, image, "md3ed-map-image", "");
    card.append(media);
    card.append(createElement("figcaption", "md3ed-map-name", name));
    grid.append(card);
  });
  if (!grid.childElementCount) return null;
  section.querySelector('.md3-card-header-actions').append(createElement('span', 'md3ed-map-count', grid.childElementCount + (grid.childElementCount === 1 ? ' map' : ' maps')));
  section.append(grid);
  return section;
}
export {
  buildEventMapPool
};
