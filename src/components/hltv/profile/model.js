import { location } from "../../../core/navigation.js";
import { mapArtworkFromUrl } from '../../../data/map-art.js';
function safeProfileHref(href) {
  try {
    const parsed = new URL(href || "", location.href);
    return ["http:", "https:", "mailto:"].includes(parsed.protocol) ? parsed.href : "";
  } catch (_) {
    return "";
  }
}
function sourceBackgroundImages(source, budget) {
  if (!source || budget.images <= 0) return [];
  const className = typeof source.className === "string" ? source.className : "";
  const hasInlineBackground = /url\(/i.test(source.style?.backgroundImage || "");
  const hasSemanticHint = source.tagName === "HEADER" || /(?:header|banner|hero|backdrop|showcase|cover)/i.test(className);
  const inlineWidth = source.style?.width?.match(/^\s*(\d+(?:\.\d+)?)px\s*$/i);
  const inlineHeight = source.style?.height?.match(/^\s*(\d+(?:\.\d+)?)px\s*$/i);
  const explicitLargeInlineBackground = hasInlineBackground && inlineWidth && inlineHeight && Number(inlineWidth[1]) * Number(inlineHeight[1]) >= 3e4;
  if (!hasSemanticHint && !explicitLargeInlineBackground) return [];
  if (!/^(?:DIV|SECTION|HEADER|ARTICLE|MAIN|ASIDE|A|FIGURE)$/.test(source.tagName)) return [];
  const remainingChecks = Number.isFinite(budget.backgroundChecks) ? budget.backgroundChecks : 96;
  if (remainingChecks <= 0) return [];
  budget.backgroundChecks = remainingChecks - 1;
  const backgroundImage = source.style?.backgroundImage || getComputedStyle(source).backgroundImage;
  if (!backgroundImage || backgroundImage === "none" || !backgroundImage.includes("url(")) return [];
  const urls = [];
  const seen = /* @__PURE__ */ new Set();
  for (const match of backgroundImage.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi)) {
    const raw = (match[1] || match[2] || match[3] || "").trim();
    const href = safeProfileHref(mapArtworkFromUrl(raw)?.src || raw);
    if (!href || !/^https?:$/.test(new URL(href).protocol) || seen.has(href)) continue;
    seen.add(href);
    urls.push(href);
    if (urls.length >= 2 || urls.length >= budget.images) break;
  }
  budget.images -= urls.length;
  return urls;
}
function isHiddenThemeVariant(source) {
  if (!(source instanceof Element)) return false;
  const darkTheme = document.documentElement.dataset.hltvMd3Theme === "dark";
  return darkTheme ? source.classList.contains("day-only") : source.classList.contains("night-only");
}
export {
  isHiddenThemeVariant,
  safeProfileHref,
  sourceBackgroundImages
};
