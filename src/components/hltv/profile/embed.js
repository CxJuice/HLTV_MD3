import { location } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
function renderProfileEmbed(source) {
  const rawSource = source.dataset.hltvMd3EmbedSrc || source.getAttribute("src") || source.getAttribute("data-src") || source.getAttribute("data-lazy-src") || "";
  if (!rawSource || rawSource.length > 2048) return null;
  let url;
  try {
    url = new URL(rawSource, location.href);
  } catch (_) {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const host = url.hostname.toLowerCase();
  const trusted = host === location.hostname.toLowerCase() || host.endsWith("." + location.hostname.toLowerCase()) || ["youtube.com", "youtube-nocookie.com", "youtu.be", "vimeo.com", "twitch.tv", "kick.com", "streamable.com", "dailymotion.com"].some((domain) => host === domain || host.endsWith("." + domain));
  if (!trusted) return null;
  const frame = createElement("iframe", "");
  frame.src = url.href;
  frame.title = source.title || source.getAttribute("aria-label") || "Embedded video";
  frame.loading = "lazy";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  frame.allowFullscreen = true;
  const output = createElement("div", "md3p-data-embed-frame");
  output.append(frame);
  if (!source.dataset.hltvMd3EmbedSrc) source.dataset.hltvMd3EmbedSrc = url.href;
  if (source.getAttribute("src") !== "about:blank") source.setAttribute("src", "about:blank");
  return output;
}
export {
  renderProfileEmbed
};
