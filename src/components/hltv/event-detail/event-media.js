import { createMaterialListItem } from "../../collections/list-item.js";
import { location } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createActionLink } from "../../actions/button.js";
import { createMaterialList } from "../../collections/list.js";

function isArchiveLink(item) {
  try {
    return new URL(item.getAttribute("href"), location.href).pathname.startsWith("/news/archive");
  } catch (_) {
    return false;
  }
}

export function buildGalleries(source) {
  const gallerySource = source.querySelector(".galleries-padding .galleries");
  if (!gallerySource) return null;
  const section = createCard({ className: "md3ed-card" });
  section.append(createElement("h2", "md3ed-card-title", "Event galleries"));
  const grid = createElement("div", "md3ed-gallery-grid");
  Array.from(gallerySource.querySelectorAll("a[href]")).forEach((item) => {
    const card = dataAnchor(item.getAttribute("href"), "md3ed-gallery-card");
    const image = sourceImage(item, "img", 360);
    if (image) appendDataImage(card, image, "md3ed-gallery-image", image.alt || "");
    card.append(createElement("span", "md3ed-gallery-name", item.textContent.replace(/\s+/g, " ").trim() || image?.alt || "Gallery"));
    grid.append(card);
  });
  if (grid.childElementCount) {
    section.append(grid);
    return section;
  }
  return null;
}

export function buildEventNews(source) {
  const newsSource = source.querySelector(".col-6 .news");
  if (!newsSource) return null;
  const section = createCard({ className: "md3ed-card" });
  const header = createElement("header", "md3ed-card-header");
  header.append(createElement("h2", "md3ed-card-title", "Event news"));
  const archiveLink = Array.from(source.querySelectorAll("a[href]")).find(isArchiveLink);
  header.append(createActionLink(archiveLink?.getAttribute("href") || "/news/archive", "md3ed-card-action", archiveLink?.textContent.replace(/\s+/g, " ").trim() || "More news", { primary: false, compact: true }));
  section.append(header);
  const list = createMaterialList({ className: "md3ed-news-list", label: "Event news" });
  const stories = Array.from(newsSource.querySelectorAll('a[href^="/news/"]')).filter(item => !isArchiveLink(item));
  stories.forEach((item) => {
    const image = sourceImage(item, "img:not(.flag):not([src*='/flags/'])", 96);
    const headline = createElement("span", "md3ed-news-title", sourceText(item, [".text-ellipsis"]) || item.textContent.trim() || image?.alt || "News");
    const card = createMaterialListItem({ className: "md3ed-news-row", href: item.getAttribute("href"), headline });
    const thumbnail = appendDataImage(card, image, "md3ed-news-image", "");
    if (thumbnail) thumbnail.slot = "start";
    list.append(card);
  });
  if (list.childElementCount) {
    section.append(list);
    return section;
  }
  return null;
}
