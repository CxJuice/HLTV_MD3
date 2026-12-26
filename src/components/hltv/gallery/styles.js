import { installPageStyles } from "../../../core/styles.js";
import css0 from "./styles/installGalleryArchiveStyles.css";
import css1 from "./styles/installGalleryAlbumStyles-1.css";
import css2 from "./styles/installGalleryPhotoViewStyles-2.css";

export function installGalleryArchiveStyles() {
  installPageStyles("hltv-md3-gallery-archive-styles", css0);
}

export function installGalleryAlbumStyles() {
  installPageStyles("hltv-md3-gallery-album-styles", css1);
}

export function installGalleryPhotoViewStyles() {
  installPageStyles("hltv-md3-gallery-view-styles", css2);
}
