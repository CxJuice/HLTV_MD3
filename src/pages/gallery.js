import { createStatus } from "../components/communication/status.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { dataAnchor } from "../components/navigation/link.js";
import { appendDataImage } from "../components/media/image.js";
import { installGalleryArchiveStyles, installGalleryAlbumStyles, installGalleryPhotoViewStyles } from "../components/hltv/gallery/styles.js";
import { createCard } from "../components/containment/card.js";
import { createPillAction } from "../components/actions/button.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { buildArchiveFilters } from "../components/selection/archive-filters.js";
import { location } from "../core/navigation.js";
import { pageFrame, pageListen } from "../core/resources.js";
function rebuildGalleryArchive() {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .galleries");
  if (!grid || !source?.querySelector(".gallery-grid-con,.gallery-event") || grid.querySelector("#hltv-md3-galleries-root")) return;
  const photoGroups = source.querySelectorAll("a.standard-headline[href] + .gallery-grid-con");
  const root = createElement("main", "md3g-root");
  root.id = "hltv-md3-galleries-root";
  root.setAttribute("aria-label", "HLTV galleries");
  const layout = createElement("div", "md3g-layout");
  const main = createElement("div", "md3g-main");
  const heading = createElement("header", "md3g-heading");
  heading.append(createElement("h1", "md3g-title", photoGroups.length ? "Photo galleries" : sourceText(source, [".standard-headline"]) || "Event galleries"));
  const pagingSource = source.querySelector(".pagination-component");
  const count = sourceText(pagingSource, [".pagination-text", ".pagination-summary"]) || pagingSource?.textContent.replace(/\s+/g, " ").trim() || "";
  if (count) heading.append(createElement("span", "md3g-count", count));
  main.append(heading);
  const filters = buildArchiveFilters(grid.querySelector(".leftCol .sidebar-con"), "galleries");
  const cards = createElement("section", "md3g-card-grid");
  cards.setAttribute("aria-label", "Photo galleries");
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
  const pageSize = 96;
  let previousAlbum, number = 0;
  const entries = galleryItems.map(item => {
    const gridGroup = item.closest(".gallery-grid-con");
    const album = gridGroup?.previousElementSibling?.matches("a.standard-headline[href]") ? gridGroup.previousElementSibling : null;
    const event = album || item.closest(".gallery-event");
    if (previousAlbum !== album) number = 0;
    previousAlbum = album;
    return { item, album, event, number: ++number };
  });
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
  if (photoGroups.length && entries.length > pageSize) {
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
  main.append(cards);
  if (pagingSource) {
    const pagination = createElement("nav", "md3g-pagination");
    pagination.setAttribute("aria-label", "Gallery pages");
    Array.from(pagingSource.querySelectorAll("a[href]")).forEach((item) => {
      pagination.append(dataAnchor(item.getAttribute("href"), "md3g-page-link", item.textContent.trim() || (item.classList.contains("pagination-next") ? "Next" : "Previous")));
    });
    if (pagination.childElementCount) main.append(pagination);
  }
  layout.append(main);
  if (filters) layout.prepend(filters);
  root.append(layout);
  grid.classList.add("md3-galleries-mounted");
  grid.append(root);
  installGalleryArchiveStyles();
}
function rebuildGalleryAlbum() {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .gallery");
  const photoSource = source?.querySelector(".thumb-con");
  if (!grid || !source || !photoSource || grid.querySelector("#hltv-md3-gallery-album-root")) return;
  const root = createElement("main", "md3ga-root");
  root.id = "hltv-md3-gallery-album-root";
  root.setAttribute("aria-label", "Gallery album");
  const layout = createElement("div", "md3ga-layout");
  const main = createElement("div", "md3ga-main");
  const eventHub = source.querySelector(".event-hub");
  const match = eventHub?.querySelector(".event-hub-featured-playoff-match");
  const header = createCard({ tag: "section", className: "md3ga-event-card", label: void 0 });
  const eventName = sourceText(match, [".featured-playoff-match-name"]) || document.title.replace(/\s*\|\s*HLTV\.org$/i, "").replace(/\s+gallery$/i, "");
  const matchLink = match ? dataAnchor(match.getAttribute("href"), "md3ga-match-link", "View featured match") : null;
  const copy = createElement("div", "md3ga-event-copy");
  copy.append(createElement("span", "md3ga-eyebrow", "Photo gallery"));
  copy.append(createElement("h1", "md3ga-title", eventName));
  const stage = sourceText(match, [".featured-playoff-match-stage"]);
  if (stage) copy.append(createElement("span", "md3ga-stage", stage));
  if (matchLink) copy.append(matchLink);
  header.append(copy);
  if (match) {
    const score = createElement("div", "md3ga-score");
    const state = sourceText(match, [".featured-playoff-match-live-score-wrapper .live-status", ".featured-playoff-match-live-score-wrapper"]) || "";
    const values = Array.from(match.querySelectorAll(".featured-playoff-match-results.team-1, .featured-playoff-match-results.team-2")).map((item) => item.textContent.replace(/\s+/g, " ").trim()).filter(Boolean);
    if (state) score.append(createElement("span", "md3ga-live-state", state));
    if (values.length) score.append(createElement("strong", "md3ga-score-value", values.join(" : ")));
    if (score.childElementCount) header.append(score);
  }
  main.append(header);
  const sourceTabs = Array.from(eventHub?.querySelectorAll(".event-hub-link[href]") || []);
  if (sourceTabs.length) {
    const nav = createElement("nav", "md3ga-event-nav");
    nav.setAttribute("aria-label", "Event sections");
    sourceTabs.forEach((item) => {
      const tab = dataAnchor(item.getAttribute("href"), "md3ga-event-nav-link", item.textContent.replace(/\s+/g, " ").trim());
      if (item.classList.contains("active")) tab.setAttribute("aria-current", "true");
      nav.append(tab);
    });
    main.append(nav);
  }
  const galleryHeader = createElement("header", "md3ga-gallery-heading");
  galleryHeader.append(createElement("h2", "md3ga-gallery-title", "Photos"));
  const photoSources = photoSource.querySelectorAll("a.thumb[href]");
  galleryHeader.append(createElement("span", "md3ga-photo-count", photoSources.length + " photos"));
  main.append(galleryHeader);
  const photos = createElement("section", "md3ga-photo-grid");
  photos.setAttribute("aria-label", "Photos in this gallery");
  const photoBatchSize = 36;
  let photoCursor = 0;
  const morePhotos = createPillAction({ label: "Show more photos", className: "md3ga-more-photos", primary: false, compact: false });
  morePhotos.type = "button";
  morePhotos.setAttribute("aria-controls", "hltv-md3-gallery-photos");
  photos.id = "hltv-md3-gallery-photos";
  const appendPhotoBatch = () => {
    const batch = document.createDocumentFragment();
    const end = Math.min(photoSources.length, photoCursor + photoBatchSize);
    for (; photoCursor < end; photoCursor += 1) {
      const item = photoSources[photoCursor];
      const index = photoCursor;
      const card = dataAnchor(item.getAttribute("href"), "md3ga-photo-card", "");
      const frame = createElement("span", "md3ga-photo-frame");
      const image = sourceImage(item, ".thumb-img", 300);
      const preview = appendDataImage(frame, image, "md3ga-photo", image?.alt || "");
      const unavailable = () => {
        frame.replaceChildren(createElement("span", "md3ga-missing-preview", "Preview unavailable"));
      };
      if (preview) preview.addEventListener("error", unavailable, { once: true });
      else unavailable();
      card.append(frame);
      card.append(createElement("span", "md3ga-photo-label", "Photo " + (index + 1)));
      batch.append(card);
    }
    photos.append(batch);
    if (photoCursor >= photoSources.length) morePhotos.remove();
  };
  morePhotos.addEventListener("click", () => {
    const firstNew = photoCursor;
    appendPhotoBatch();
    photos.children[firstNew]?.focus();
  });
  appendPhotoBatch();
  if (!photos.childElementCount) photos.append(createStatus({tag:"p",className:"md3ga-empty",label:"No photos are available in this gallery.",kind:"status"}));
  main.append(photos);
  if (photoSources.length > photoBatchSize) main.append(morePhotos);
  layout.append(main);
  root.append(layout);
  grid.classList.add("md3-gallery-album-mounted");
  grid.append(root);
  installGalleryAlbumStyles();
  // Native #p… IDs live in the hidden source column. Locate the corresponding
  // visible card even when the viewer returns to a later batch.
  function revealPhoto() {
    photos.querySelector("[aria-current]")?.removeAttribute("aria-current");
    if (!/^#p\d+$/.test(location.hash)) return;
    const index = Array.from(photoSources).findIndex(item =>
      item.querySelector(".thumb-id-con[id]")?.id === location.hash.slice(1));
    if (index < 0) return;
    while (photoCursor <= index) appendPhotoBatch();
    const card = photos.children[index];
    card.setAttribute("aria-current", "true");
    card.focus({ preventScroll: true });
    card.scrollIntoView({ block: "center", behavior: "instant" });
  }
  pageFrame(revealPhoto);
  pageListen(window, "hashchange", revealPhoto);
}
function attachPhotoTag(link, tag, stage) {
  if (!tag) return;
  let values;
  try {
    values = JSON.parse(tag.dataset.inlineStyle || "{}");
  } catch {
    return;
  }
  const [left, top, width, height] = ["left", "top", "width", "height"].map(key => {
    const value = values?.[key] ?? tag.style[key];
    return /^\d+(?:\.\d+)?%$/.test(value) ? Number.parseFloat(value) : NaN;
  });
  if (!(left < 100 && top < 100 && width > 0 && height > 0)) return;
  const box = createElement("span", "md3gv-tag");
  box.setAttribute("aria-hidden", "true");
  box.hidden = true;
  box.style.left = left + "%";
  box.style.top = top + "%";
  box.style.width = Math.min(width, 100 - left) + "%";
  box.style.height = Math.min(height, 100 - top) + "%";
  stage.append(box);
  const sync = () => { box.hidden = !link.matches(":hover, :focus-visible"); };
  for (const event of ["mouseenter", "mouseleave", "focus", "blur"]) link.addEventListener(event, sync);
}
function rebuildGalleryPhotoView() {
  const grid = document.querySelector(".colCon");
  const photo = document.querySelector(".contentCol .gallerypicture, #overlay .gallerypictureoverlay .gallerypicture");
  if (!grid || !photo || grid.querySelector("#hltv-md3-gallery-view-root")) return;
  const sourceRoot = photo.closest(".gallerypictureoverlay") || photo.parentElement || photo;
  const sourceImageNode = photo.querySelector("img.picture");
  if (!sourceImageNode || photo.closest(".gallerypictureoverlay") && !sourceRoot.querySelector(".pictureButtonHolder")) return;
  const root = createElement("main", "md3gv-root");
  root.id = "hltv-md3-gallery-view-root";
  root.setAttribute("aria-label", "Gallery photo viewer");
  const imageData = sourceImage(sourceImageNode, null, 1200);
  const album = sourceRoot.querySelector('.eventlink a[href^="/gallery/"]') || Array.from(sourceRoot.querySelectorAll("a[href]")).find((link) => /^\/gallery\/\d+\//.test(link.getAttribute("href") || ""));
  const photographer = sourceRoot.querySelector(".photographer a[href]");
  const imageDescription = sourceText(photo, [".picture-stuff .text", ".picture-description", ".caption"]).replaceAll("&amp;", "&");
  const heading = createElement("header", "md3gv-heading");
  const headingCopy = createElement("div", "md3gv-heading-copy");
  headingCopy.append(createElement("h1", "md3gv-title", album?.textContent.trim() || "Photo"));
  if (album) headingCopy.append(dataAnchor(album.getAttribute("href"), "md3gv-album-link", "Back to album"));
  heading.append(headingCopy);
  const copyrightSource = sourceRoot.querySelector(".pictureButtonHolder .tooltip-box");
  const copyrightText = sourceRoot.querySelector(".pictureButtonHolder .pictureButton span")?.textContent.replace(/\s+/g, " ").trim();
  const viewer = createElement("section", "md3gv-viewer");
  const toolbar = createElement("nav", "md3gv-toolbar");
  toolbar.setAttribute("aria-label", "Photo navigation and actions");
  const previous = sourceRoot.querySelector("a.fa-chevron-left[href]");
  const next = sourceRoot.querySelector("a.fa-chevron-right[href]");
  if (previous) toolbar.append(dataAnchor(previous.getAttribute("href"), "md3gv-nav-link", "‹ Previous"));
  if (next) toolbar.append(dataAnchor(next.getAttribute("href"), "md3gv-nav-link", "Next ›"));
  const download = sourceRoot.querySelector(".pictureButtonHolder a[href]");
  if (download) {
    const link = dataAnchor(download.getAttribute("href"), "md3gv-download", "Download original");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    toolbar.append(link);
  }
  if (toolbar.childElementCount) heading.append(toolbar);
  viewer.append(heading);
  const frame = createElement("figure", "md3gv-image-frame");
  const stage = createElement("div", "md3gv-stage");
  frame.append(stage);
  if (imageData) {
    // currentSrc can still be empty while the native picture is loading.
    const avif = sourceImageNode.closest("picture")?.querySelector('source[type="image/avif"]');
    const candidate = avif?.srcset.trim().split(/\s+/)[0];
    const preview = candidate?.startsWith("https://img-cdn.hltv.org/gallerypicture/") ? candidate : sourceImageNode.currentSrc || imageData.src;
    const image = appendDataImage(stage, { ...imageData, src: preview }, "md3gv-image", imageData.alt || imageDescription || "Gallery photo", "eager");
    image.addEventListener("error", () => {
      if (image.src !== imageData.src) {
        image.src = imageData.src;
        return;
      }
      stage.replaceChildren(createElement("span", "md3gv-unavailable", "Photo unavailable"));
    });
  }
  if (imageDescription) frame.append(createElement("figcaption", "md3gv-caption", imageDescription));
  viewer.append(frame);
  const metadata = createElement("div", "md3gv-metadata");
  if (photographer) {
    const link = dataAnchor(photographer.getAttribute("href"), "md3gv-author", photographer.textContent.replace(/\s+/g, " ").trim());
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    metadata.append(link);
  } else {
    const credit = sourceText(photo, [".photographer"]);
    if (credit) metadata.append(createElement("span", "md3gv-author", credit));
  }
  const people = Array.from(photo.querySelectorAll(".picture-stuff a[href]")).filter((link) => link !== photographer && link !== album);
  if (people.length) {
    const tagged = createElement("div", "md3gv-tagged-people");
    tagged.setAttribute("aria-label", "People in this photo");
    tagged.append(createElement("span", "md3gv-tagged-label", "People"));
    const tags = new Map(Array.from(photo.querySelectorAll(".picture-tag[id]"), tag => [tag.id, tag]));
    for (const person of people) {
      const link = dataAnchor(person.getAttribute("href"), "md3gv-person", person.textContent.trim());
      attachPhotoTag(link, tags.get(person.dataset.onhovershow), stage);
      tagged.append(link);
    }
    metadata.append(tagged);
  }
  if (copyrightText && copyrightSource) {
    const notice = createElement("details", "md3gv-copyright");
    const text = Array.from(copyrightSource.childNodes, node => node.textContent.trim()).filter(Boolean).join(" ");
    notice.append(createElement("summary", "", copyrightText), createElement("p", "", text));
    metadata.append(notice);
  } else if (copyrightText) metadata.append(createElement("span", "md3gv-copyright", copyrightText));
  if (metadata.childElementCount) viewer.append(metadata);
  root.append(viewer);
  grid.classList.add("md3-gallery-view-mounted");
  grid.append(root);
  installGalleryPhotoViewStyles();
}
export {
  rebuildGalleryAlbum,
  rebuildGalleryArchive,
  rebuildGalleryPhotoView
};
