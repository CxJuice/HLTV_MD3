import css0 from "./styles/installGalleryArchiveStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
import css1 from "./styles/installGalleryAlbumStyles-1.css";
import css2 from "./styles/installGalleryPhotoViewStyles-2.css";
function installGalleryArchiveStyles() {
  if (document.getElementById("hltv-md3-gallery-archive-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-gallery-archive-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
function installGalleryAlbumStyles() {
  if (document.getElementById("hltv-md3-gallery-album-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-gallery-album-styles";
  style.textContent = css1;
  installUserscriptStyle(style);
}
function installGalleryPhotoViewStyles() {
  if (document.getElementById("hltv-md3-gallery-view-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-gallery-view-styles";
  style.textContent = css2;
  installUserscriptStyle(style);
}
export {
  installGalleryAlbumStyles,
  installGalleryArchiveStyles,
  installGalleryPhotoViewStyles
};
