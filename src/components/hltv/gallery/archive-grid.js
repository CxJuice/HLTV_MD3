import { createStatus } from "../../communication/status.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createNativeControl } from "../../inputs/native-control.js";

function readGalleryEntries(source) {
  const galleryItems = [];
  const seenGalleryHrefs = /* @__PURE__ */ new Set();
  source.querySelectorAll(".gallery-event a.gallery-tile[href], .gallery-grid-con a[href]").forEach((item) => {
    const href = item.getAttribute("href");
    if (!href || seenGalleryHrefs.has(href)) return;
    seenGalleryHrefs.add(href);
    galleryItems.push(item);
  });
  // Team galleries can contain thousands of thumbnails. Keep numbering local
  // to the original album even when a range begins halfway through it.
  let previousAlbum, number = 0;
  return galleryItems.map(item => {
    const gridGroup = item.closest(".gallery-grid-con");
    const album = gridGroup?.previousElementSibling?.matches("a.standard-headline[href]") ? gridGroup.previousElementSibling : null;
    const event = album || item.closest(".gallery-event");
    if (previousAlbum !== album) number = 0;
    previousAlbum = album;
    return { item, album, event, number: ++number };
  });
}

export function buildArchiveGrid(source, heading, grouped) {
  const cards = createElement("section", "md3g-card-grid");
  cards.setAttribute("aria-label", "Photo galleries");
  const entries = readGalleryEntries(source);
  const pageSize = 96;
  let lastEvent, groupName;
  function appendGalleryItem({ item, album, event, number }) {
    if (event && event !== lastEvent) {
      lastEvent = event;
      const header = album || event.querySelector(".gallery-event-header");
      groupName = album ? album.textContent.trim() : sourceText(header, [".gallery-event-name"]);
      const href = header?.getAttribute("href");
      const group = createElement("h2", "md3g-event");
      group.append(href ? dataAnchor(href, "md3g-event-link", groupName || "Go to event") : groupName);
      const meta = Array.from(header?.querySelectorAll(".gallery-event-meta-item") || [], node => node.textContent.trim()).filter(Boolean);
      if (meta.length) group.append(createElement("span", "md3g-count", meta.join(" · ")));
      cards.append(group);
    }
    const card = dataAnchor(item.getAttribute("href"), "md3g-card");
    const picture = createElement("span", "md3g-image-frame");
    const image = sourceImage(item, ".preview-img, .gallery-tile-img", 360);
    if (image) appendDataImage(picture, image, "md3g-image", image.alt || "Gallery preview");
    card.append(picture);
    const title = sourceText(item, [".gallery-tile-day", ".gallery-name > div:not(.gallery-day)", ".gallery-name", ".gallery-tile-caption"]) || (album ? "Photo " + number : "Photo gallery");
    const copy = createElement("span", "md3g-copy");
    copy.append(createElement("strong", "md3g-name", title));
    const day = sourceText(item, [".gallery-tile-count", ".gallery-day"]);
    if (event) card.setAttribute("aria-label", [groupName, title, day].filter(Boolean).join(" · "));
    if (day) copy.append(createElement("span", "md3g-day", day));
    card.append(copy);
    cards.append(card);
  }
  if (grouped && entries.length > pageSize) {
    const range = createNativeControl({tag:"select", className:"md3g-range"});
    range.setAttribute("aria-label", "Photo range");
    cards.id = "md3g-photo-range";
    range.setAttribute("aria-controls", cards.id);
    for (let start = 0; start < entries.length; start += pageSize) {
      const end = Math.min(start + pageSize, entries.length);
      const option = createNativeControl({tag:"option", label:`${start + 1}–${end} of ${entries.length} photos`});
      option.value = String(start);
      range.append(option);
    }
    function renderRange() {
      const start = Number(range.value);
      cards.replaceChildren();
      lastEvent = groupName = undefined;
      entries.slice(start, start + pageSize).forEach(appendGalleryItem);
    }
    range.addEventListener("change", renderRange);
    heading.append(range);
    renderRange();
  } else {
    entries.forEach(appendGalleryItem);
  }
  if (!cards.childElementCount) cards.append(createStatus({tag:"p",className:"md3g-empty",label:"No galleries are available on this page.",kind:"status"}));
  return cards;
}
