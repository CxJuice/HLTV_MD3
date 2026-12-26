import { location } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { sourceImage } from "../../../data/source.js";

export function renderProfileAudio(source) {
  const rawSource = source.currentSrc || source.getAttribute("src") || source.querySelector("source[src]")?.getAttribute("src");
  let mediaUrl;
  try {
    mediaUrl = new URL(rawSource, location.href);
  } catch (_) {
    return null;
  }
  const host = mediaUrl.hostname.toLowerCase();
  const trustedHost = host === location.hostname.toLowerCase() || host.endsWith("." + location.hostname.toLowerCase()) || host === "hltv.org" || host.endsWith(".hltv.org");
  if (mediaUrl.protocol !== "https:" || !trustedHost) return null;
  const audio = createElement("audio", "md3p-data-audio");
  audio.src = mediaUrl.href;
  audio.controls = true;
  audio.preload = "none";
  audio.setAttribute("aria-label", "Player pronunciation audio");
  return audio;
}

export function renderProfileImage(source, budget) {
  const darkTheme = document.documentElement.dataset.hltvMd3Theme === "dark";
  if (source.classList.contains("night-only") && !darkTheme || source.classList.contains("day-only") && darkTheme) return null;
  if (budget.images <= 0) return null;
  const displayWidth = Number.parseInt(source.getAttribute("width") || source.getAttribute("data-width") || "", 10) || 0;
  const displayHeight = Number.parseInt(source.getAttribute("height") || source.getAttribute("data-height") || "", 10) || 0;
  const inferredLogoWidth = !displayWidth && source.naturalWidth > 0 && source.naturalWidth <= 128 ? source.naturalWidth : 0;
  const requestedWidth = displayWidth || inferredLogoWidth;
  const data = sourceImage(source, null, requestedWidth ? Math.min(360, Math.max(48, requestedWidth)) : 180);
  if (!data) return null;
  budget.images -= 1;
  const image = createElement("img", "md3p-data-image");
  if (source.matches(".trophy-mvp-badge")) image.classList.add("md3p-trophy-mvp-badge");
  image.src = data.src;
  image.alt = data.alt || (source.closest(".gallery-grid") ? "Player gallery photo" : "");
  image.loading = "lazy";
  image.decoding = "async";
  if (source.matches(".teamImg,.team-logo,.teamlogo,.teamlogo-img,.team-logo-img") || source.closest(".team-logo,.teamlogo,.team-logo-container,.transfer-team-container,.rank,.col-box.rank") || /team.?logo/i.test(data.src)) image.classList.add("md3p-data-team-logo");
  if (displayWidth > 0 && displayHeight > 0 && displayWidth <= 128 && displayHeight <= 128) {
    image.classList.add("md3p-data-small-image");
    image.width = displayWidth;
    image.height = displayHeight;
    image.style.width = displayWidth + "px";
    image.style.height = displayHeight + "px";
    image.style.maxWidth = "100%";
    image.style.maxHeight = "128px";
    image.style.objectFit = "contain";
  }
  return image;
}

export function appendProfileBackground(output, backgroundImages) {
  output.classList.add("md3p-data-background-host");
  const layer = createElement("span", "md3p-data-background-layer");
  layer.setAttribute("aria-hidden", "true");
  backgroundImages.forEach((src) => {
    const image = createElement("img", "md3p-data-background-image");
    image.src = src;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.setAttribute("aria-hidden", "true");
    layer.append(image);
  });
  const childOutput = createElement("div", "md3p-data-background-content");
  output.append(layer, childOutput);
  return childOutput;
}
