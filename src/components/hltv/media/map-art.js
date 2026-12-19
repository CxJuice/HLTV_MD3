import { appendDataImage } from "../../media/image.js";
import { mapArtwork } from '../../../data/map-art.js';
function resultMapArtwork(name, fallback) {
  return mapArtwork(name, fallback);
}
function appendResultMapImage(parent, data, fallback, className, name) {
  const image = appendDataImage(parent, data, className, name);
  if (image && fallback?.src && fallback.src !== data.src) image.addEventListener("error", () => {
    image.src = fallback.src;
    image.removeAttribute("width");
    image.removeAttribute("height");
  }, { once: true });
  return image;
}
export {
  appendResultMapImage,
  resultMapArtwork
};
