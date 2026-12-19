import { safeProfileHref } from "../profile/model.js";
import { sourceText } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
function buildConfirmedEpisodeCard(source) {
  if (!(source instanceof Element)) return null;
  const href = safeProfileHref(source.getAttribute("href"));
  const lines = (source.textContent || source.textContent || "").split(/\r?\n/).map((line) => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  const imageSource = source.querySelector("img");
  const title = sourceText(source, [".vod-title", ".title"]) || lines[0] || imageSource?.alt || "HLTV Confirmed episode";
  const description = sourceText(source, [".vod-description", ".description"]) || (lines.length > 2 ? lines[1] : "");
  const date = sourceText(source, [".vod-date", ".date"]) || (lines.length > 2 ? lines[lines.length - 1] : "");
  const card = dataAnchor(href, "md3c-episode-card");
  card.setAttribute("aria-label", [title, date].filter(Boolean).join(", "));
  const media = createElement("span", "md3c-episode-media");
  const rawImageSrc = imageSource?.currentSrc || imageSource?.getAttribute("src") || imageSource?.getAttribute("data-src") || "";
  let safeImageSrc = "";
  try {
    const parsed = new URL(rawImageSrc, location.href);
    if (parsed.protocol === "https:") safeImageSrc = parsed.href;
  } catch (_) {
  }
  if (safeImageSrc) {
    const image = createElement("img", "md3c-episode-image");
    image.src = safeImageSrc;
    image.alt = imageSource?.alt || title;
    image.loading = "lazy";
    image.decoding = "async";
    media.append(image);
  } else media.append(createElement("span", "md3c-episode-placeholder", "HLTV Confirmed"));
  const copy = createElement("span", "md3c-episode-copy");
  copy.append(createElement("span", "md3c-episode-title", title));
  if (description && description !== title) copy.append(createElement("span", "md3c-episode-description", description));
  if (date) copy.append(createElement("span", "md3c-episode-date", date));
  card.append(media, copy);
  return card;
}
export {
  buildConfirmedEpisodeCard
};
