import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { createActionLink } from "../../actions/button.js";
import { renderProfileEmbed } from "../profile/embed.js";
import { nodeText } from "../../foundation/text.js";

export function createVideo(source) {
  const video = source.querySelector("#video iframe");
  return video && renderProfileEmbed(video);
}

export function createArticle(source, nickname) {
  const article = source.querySelector("#article a.article-container[href]");
  if (!article) return null;
  const heading = sourceText(article, [".article-title > :first-child"]) || "Hall of Fame: " + nickname;
  const link = dataAnchor(article.getAttribute("href"), "md3hfp-feature");
  const picture = sourceImage(article, "img", 640);
  if (picture) appendDataImage(link, picture, "md3hfp-feature-picture", "");
  link.append(createElement("strong", "", heading));
  const meta = article.querySelector(".article-info");
  if (meta) link.append(createElement("span", "md3hfp-card-copy", Array.from(meta.childNodes, item => item.textContent.trim()).filter(Boolean).join(" · ")));
  return link;
}

export function createHighlights(source) {
  const quoteSources = Array.from(source.querySelectorAll(".commitee-highlights .hof-slider-element"));
  if (!quoteSources.length) return null;
  const quoteGrid = createElement("div", "md3hfp-quote-grid");
  quoteSources.slice(0, 8).forEach((quoteSource) => {
    const quoteText = Array.from(quoteSource.childNodes)
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map(nodeText).filter(Boolean).join(" ");
    const author = sourceText(quoteSource, [".comitee-member"]).replace(/^\s*[-–—]\s*/, "").trim();
    if (!quoteText) return;
    const card = createElement("blockquote", "md3hfp-quote-card");
    card.append(createElement("p", "md3hfp-quote-text", quoteText));
    if (author) card.append(createElement("footer", "md3hfp-quote-author", author));
    quoteGrid.append(card);
  });
  return quoteGrid.childElementCount ? quoteGrid : null;
}

export function createPhotos(source, nickname) {
  const gallerySource = source.querySelector(".gallery-grid");
  const galleryLinks = Array.from(gallerySource?.querySelectorAll('a[href^="/gallery/view/"]') || []);
  if (!galleryLinks.length) return null;
  const body = document.createDocumentFragment();
  const galleryHeader = createElement("div", "md3hfp-section-actions");
  const allPhotosSource = source.querySelector('a[href*="/galleries?player="]');
  const allPhotosHref = safeProfileHref(allPhotosSource?.getAttribute("href"));
  if (allPhotosHref) galleryHeader.append(createActionLink(allPhotosHref, "md3hfp-action", nodeText(allPhotosSource) || "All photos", { primary: false, compact: false }));
  if (galleryHeader.childElementCount) body.append(galleryHeader);
  const galleryGrid = createElement("div", "md3hfp-gallery-grid");
  galleryLinks.forEach((photoSource, index) => {
    const href = safeProfileHref(photoSource.getAttribute("href"));
    const image = sourceImage(photoSource, "img", 320);
    if (!href || !image) return;
    const photo = dataAnchor(href, "md3hfp-photo");
    appendDataImage(photo, image, "md3hfp-photo-image", image.alt || `${nickname} photo ${index + 1}`);
    photo.setAttribute("aria-label", `Open photo ${index + 1} of ${nickname}`);
    galleryGrid.append(photo);
  });
  if (!galleryGrid.childElementCount) return null;
  body.append(galleryGrid);
  return body;
}
