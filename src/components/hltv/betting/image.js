import { location } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
function appendBettingImage(parent, source, className, alt = "") {
  const rawSource = source?.currentSrc || source?.getAttribute("src") || source?.getAttribute("data-src") || "";
  let safeSource = "";
  try {
    const parsed = new URL(rawSource, location.href);
    if (parsed.protocol === "https:") safeSource = parsed.href;
  } catch (_) {
  }
  if (!safeSource) return null;
  const image = createElement("img", className);
  image.src = safeSource;
  image.alt = alt || source?.alt || "";
  image.loading = "lazy";
  image.decoding = "async";
  parent.append(image);
  return image;
}
export {
  appendBettingImage
};
