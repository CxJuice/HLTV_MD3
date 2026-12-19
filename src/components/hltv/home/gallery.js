import { sourceImage, sourceHref } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement, component } from "../../foundation/element.js";
function buildHomeGallery(source) {
  if (!source) return null;
  const image = sourceImage(source, ".thumb, picture img, img", 280);
  const anchors = Array.from(source.querySelectorAll("a[href]"));
  const imageAnchor = anchors.find((anchor) => anchor.querySelector("img"));
  const titleAnchor = anchors.find((anchor) => !anchor.querySelector("img") && anchor.textContent.trim()) || imageAnchor;
  const title = titleAnchor?.textContent?.replace(/\s+/g, " ").trim() || image?.alt || "Gallery spotlight";
  const card = component(createElement('figure', 'md3n-gallery-card'), 'gallery-preview');
  if (image) {
    const photoLink = dataAnchor(
      imageAnchor?.getAttribute("href") || titleAnchor?.getAttribute("href") || sourceHref(source),
      "md3n-gallery-image-link"
    );
    photoLink.setAttribute("aria-label", "View gallery: " + title);
    appendDataImage(photoLink, image, "md3n-gallery-image", "");
    card.append(photoLink);
  }
  const albumHref = titleAnchor?.getAttribute("href") || sourceHref(source);
  const caption = createElement('figcaption', 'md3n-gallery-caption');
  if (albumHref) caption.append(dataAnchor(albumHref, "md3n-gallery-title", title));
  else caption.append(createElement("span", "md3n-gallery-title", title));
  card.append(caption);
  return card;
}
export {
  buildHomeGallery
};
