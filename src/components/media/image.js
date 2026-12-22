import { createElement } from "../foundation/element.js";
import { isNationalTeam } from "../../data/national-team.js";
import { isDark } from "../../core/theme.js";
function appendDataImage(parent, data, className, altOverride, loading = "lazy") {
  if (!data?.src) return null;
  const image = createElement("img", className || "");
  image.loading = loading;
  image.decoding = "async";
  if (loading === "eager") image.fetchPriority = "high";
  if (data.lightSrc && data.darkSrc) {
    image.dataset.md3LightSrc = data.lightSrc;
    image.dataset.md3DarkSrc = data.darkSrc;
    image.src = isDark() ? data.darkSrc : data.lightSrc;
  } else image.src = data.src;
  if (data.src.includes("/teamlogo/") && isNationalTeam(data.alt || data.title)) {
    image.dataset.md3NationalTeam = "true";
  }
  image.alt = altOverride ?? data.alt ?? "";
  if (Number.isFinite(data.width) && data.width > 0 && Number.isFinite(data.height) && data.height > 0) {
    image.width = Math.round(data.width);
    image.height = Math.round(data.height);
  }
  if (data.title) image.title = data.title;
  parent.append(image);
  return image;
}
export {
  appendDataImage
};
