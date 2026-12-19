import { appendDataImage } from "./image.js";
import { themePortrait } from "./player-portrait.js";

const silhouette = "/img/static/player/player_silhouette.png";

export function appendPlayerPortrait(parent, data, className, alt = "", loading = "lazy") {
  const image = appendDataImage(parent, data?.src ? data : { src: silhouette }, className, alt, loading);
  if (new URL(image.src).pathname === silhouette) {
    image.classList.add("md3-player-silhouette");
  } else {
    image.addEventListener("error", () => {
      image.classList.add("md3-player-silhouette");
      image.src = silhouette;
    }, { once: true });
    themePortrait(image);
  }
  return image;
}
