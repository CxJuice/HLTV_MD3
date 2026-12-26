import { createStatus } from "../../communication/status.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createCard } from "../../containment/card.js";
import { createPillAction } from "../../actions/button.js";
import { pageFrame, pageListen } from "../../../core/resources.js";
import { location } from "../../../core/navigation.js";
import { buildEventTabContext, buildEventTabNavigation } from "../event-detail/event-navigation.js";

export function appendAlbumHeader(source, grid, root, main) {
  const eventHub = source.querySelector(".event-hub");
  const match = eventHub?.querySelector(".event-hub-featured-playoff-match");
  const header = createCard({ tag: "section", className: "md3ga-event-card", label: void 0 });
  const eventName = sourceText(match, [".featured-playoff-match-name"]) || source.ownerDocument.title.replace(/\s*\|\s*HLTV\.org$/i, "").replace(/\s+gallery$/i, "");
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
  const eventContext = grid.isConnected && buildEventTabContext(eventHub);
  if (eventContext || !grid.isConnected) {
    if (eventContext) root.append(eventContext);
    header.classList.add("md3ga-album-info");
    if (!match) copy.querySelector(".md3ga-eyebrow").remove();
  } else {
    const eventNav = buildEventTabNavigation(eventHub);
    if (eventNav) root.append(eventNav);
  }
}

function buildThumbnail(item, index) {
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
  return card;
}

export function appendAlbumPhotos(main, photoSource) {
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
      batch.append(buildThumbnail(photoSources[photoCursor], photoCursor));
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
  return function watchPhotoHash() {
    // Native #p… IDs live in the hidden source column. Locate the corresponding
    // visible card even when the viewer returns to a later batch.
    function revealPhoto() {
      if (!photos.isConnected) return;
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
  };
}
