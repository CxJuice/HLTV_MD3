import { createPageRoot, createPageLayout } from "../layout/page-root.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { dataAnchor } from "../components/navigation/link.js";
import { installGalleryArchiveStyles, installGalleryAlbumStyles, installGalleryPhotoViewStyles } from "../components/hltv/gallery/styles.js";
import { buildArchiveFilters } from "../components/selection/archive-filters.js";
import { buildArchiveGrid } from "../components/hltv/gallery/archive-grid.js";
import { appendAlbumHeader, appendAlbumPhotos } from "../components/hltv/gallery/album.js";
import { appendPhotoViewer } from "../components/hltv/gallery/photo-viewer.js";

function rebuildGalleryArchive() {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .galleries");
  if (!grid || !source?.querySelector(".gallery-grid-con,.gallery-event") || grid.querySelector("#hltv-md3-galleries-root")) return;
  const photoGroups = source.querySelectorAll("a.standard-headline[href] + .gallery-grid-con");
  const root = createPageRoot("galleries", "md3g-root", "HLTV galleries");
  const { layout, main } = createPageLayout("md3g");
  const heading = createElement("header", "md3g-heading");
  heading.append(createElement("h1", "md3g-title", photoGroups.length ? "Photo galleries" : sourceText(source, [".standard-headline"]) || "Event galleries"));
  const pagingSource = source.querySelector(".pagination-component");
  const count = sourceText(pagingSource, [".pagination-text", ".pagination-summary"]) || pagingSource?.textContent.replace(/\s+/g, " ").trim() || "";
  if (count) heading.append(createElement("span", "md3g-count", count));
  main.append(heading);
  const filters = buildArchiveFilters(grid.querySelector(".leftCol .sidebar-con"), "galleries");
  main.append(buildArchiveGrid(source, heading, photoGroups.length > 0));
  if (pagingSource) {
    const pagination = createElement("nav", "md3g-pagination");
    pagination.setAttribute("aria-label", "Gallery pages");
    Array.from(pagingSource.querySelectorAll("a[href]")).forEach((item) => {
      pagination.append(dataAnchor(item.getAttribute("href"), "md3g-page-link", item.textContent.trim() || (item.classList.contains("pagination-next") ? "Next" : "Previous")));
    });
    if (pagination.childElementCount) main.append(pagination);
  }
  if (filters) layout.prepend(filters);
  root.append(layout);
  grid.classList.add("md3-galleries-mounted");
  grid.append(root);
  installGalleryArchiveStyles();
}

function rebuildGalleryAlbum(source = document.querySelector(".contentCol .gallery"), grid = document.querySelector(".colCon")) {
  const photoSource = source?.querySelector(".thumb-con");
  if (!grid || !source || !photoSource || grid.querySelector("#hltv-md3-gallery-album-root")) return;
  const root = createPageRoot("gallery-album", "md3ga-root", "Gallery album");
  const { layout, main } = createPageLayout("md3ga");
  appendAlbumHeader(source, grid, root, main);
  const watchPhotoHash = appendAlbumPhotos(main, photoSource);
  root.append(layout);
  grid.classList.add("md3-gallery-album-mounted");
  grid.append(root);
  installGalleryAlbumStyles();
  watchPhotoHash();
}

function rebuildGalleryPhotoView() {
  const grid = document.querySelector(".colCon");
  const photo = document.querySelector(".contentCol .gallerypicture, #overlay .gallerypictureoverlay .gallerypicture");
  if (!grid || !photo || grid.querySelector("#hltv-md3-gallery-view-root")) return;
  const sourceRoot = photo.closest(".gallerypictureoverlay") || photo.parentElement || photo;
  const sourceImageNode = photo.querySelector("img.picture");
  if (!sourceImageNode || photo.closest(".gallerypictureoverlay") && !sourceRoot.querySelector(".pictureButtonHolder")) return;
  const root = createPageRoot("gallery-view", "md3gv-root", "Gallery photo viewer");
  appendPhotoViewer(root, photo, sourceRoot, sourceImageNode);
  grid.classList.add("md3-gallery-view-mounted");
  grid.append(root);
  installGalleryPhotoViewStyles();
}
export {
  rebuildGalleryAlbum,
  rebuildGalleryArchive,
  rebuildGalleryPhotoView
};
