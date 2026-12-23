import { sourceImageCandidateCache } from "../core/page-state.js";
import { location } from "../core/navigation.js";
import { mapArtworkFromUrl } from './map-art.js';
function sourceHref(source) {
  if (!source) return "";
  const anchor = source.matches?.("a[href]") ? source : source.querySelector("a[href]");
  return anchor?.getAttribute("href") || "";
}
function sourceText(source, selectors) {
  if (!source) return "";
  for (const selector of selectors || []) {
    const node = source.matches?.(selector) ? source : source.querySelector(selector);
    const text = node?.textContent?.replace(/\s+/g, " ").trim();
    if (text) return text;
  }
  return "";
}
function sourceImage(source, selector, targetCssWidth) {
  let image = source?.matches?.("img") ? source : source?.querySelector(selector || "img");
  if (image && !image.matches("img")) image = image.querySelector("img") || source?.querySelector("img");
  if (!image) return null;
  const largest = targetCssWidth === "largest";
  const declaredWidth = largest && image.getAttribute("src")?.match(/[?&]w=(\d+)/)?.[1];
  const baseWidth = Number(declaredWidth) || Number.parseInt(image.getAttribute("width") || "", 10) || image.naturalWidth || 200;
  const srcset = image.getAttribute("srcset") || image.getAttribute("data-srcset") || "";
  const fallbackSources = [
    image.getAttribute("src"),
    image.getAttribute("data-src"),
    image.getAttribute("data-original"),
    image.getAttribute("data-lazy-src"),
    image.currentSrc
  ];
  const signature = `${srcset}\0${fallbackSources.join("\0")}\0${baseWidth}`;
  let cached = sourceImageCandidateCache.get(image);
  if (!cached || cached.signature !== signature) {
    const candidates2 = srcset.split(",").map((candidate) => {
      const [url, descriptor] = candidate.trim().split(/\s+/, 2);
      const amount = Number.parseFloat(descriptor || "") || 0;
      const width = descriptor?.endsWith("w") ? amount : descriptor?.endsWith("x") ? amount * baseWidth : 0;
      return { url, width };
    }).filter((candidate) => candidate.url);
    const knownUrls = new Set(candidates2.map((candidate) => candidate.url));
    fallbackSources.forEach((url) => {
      if (url && !url.startsWith("data:image/gif") && !knownUrls.has(url)) {
        knownUrls.add(url);
        let width = baseWidth;
        try {
          const urlWidth = Number.parseInt(new URL(url, location.href).searchParams.get("w") || "", 10);
          if (Number.isFinite(urlWidth) && urlWidth > 0) width = urlWidth;
        } catch (_) {
        }
        candidates2.push({ url, width });
      }
    });
    candidates2.sort((a, b) => a.width - b.width);
    cached = { signature, candidates: candidates2 };
    sourceImageCandidateCache.set(image, cached);
  }
  const targetWidth = largest ? Number.POSITIVE_INFINITY : Math.min(1200, (targetCssWidth || 80) * Math.min(window.devicePixelRatio || 1, 2));
  const { candidates } = cached;
  const nextLarger = candidates.find((candidate) => candidate.width >= targetWidth);
  let nearestSmaller = null;
  for (let index = candidates.length - 1; index >= 0; index -= 1) {
    if (candidates[index].width < targetWidth) {
      nearestSmaller = candidates[index];
      break;
    }
  }
  const selected = nearestSmaller && nearestSmaller.width >= targetWidth * 0.85 ? nearestSmaller : nextLarger || candidates.at(-1);
  const src = selected?.url || image.currentSrc || image.getAttribute("src") || image.getAttribute("data-src") || "";
  if (!src || src.startsWith("data:image/gif")) return null;
  try {
    const mapArtwork = mapArtworkFromUrl(src);
    const sourceWidth = Math.max(1, Math.round(Number(selected?.width) || baseWidth));
    const nativeWidth = Math.max(1, Number(image.naturalWidth) || baseWidth);
    const nativeHeight = Math.max(1, Number(image.naturalHeight) || Math.round(nativeWidth * 0.75));
    const themedSiblings = image.matches(".day-only, .night-only") ? Array.from(image.parentElement?.children || []).filter((node) => node.matches("img") && node.alt === image.alt) : [];
    const themeSource = (className) => {
      const node = themedSiblings.find((sibling) => sibling.classList.contains(className));
      const url = node?.getAttribute("src") || node?.getAttribute("data-src");
      return url && !url.startsWith("data:image/gif") ? new URL(mapArtworkFromUrl(url)?.src || url, location.href).href : "";
    };
    return {
      src: new URL(mapArtwork?.src || src, location.href).href,
      lightSrc: themeSource("day-only"),
      darkSrc: themeSource("night-only"),
      alt: image.getAttribute("alt") || image.getAttribute("title") || "",
      title: image.getAttribute("title") || "",
      width: mapArtwork?.width || sourceWidth,
      height: mapArtwork?.height || Math.max(1, Math.round(sourceWidth * nativeHeight / nativeWidth)),
      requestedWidth: Math.ceil(targetWidth)
    };
  } catch (_) {
    return null;
  }
}
function sourceRowData(source, options = {}) {
  const href = sourceHref(source);
  const image = sourceImage(source, options.imageSelector || ".newsflag, .flag, .team-logo, .player-image, img", options.imageWidth || 80);
  const title = sourceText(source, options.titleSelectors || [
    ".newstext",
    ".topic",
    ".team-name",
    ".teamName",
    ".event-name",
    ".player-name",
    ".col-box.text-center a",
    ".transfer-player-name",
    ".fpl-player-name",
    ".rank-name"
  ]) || source?.getAttribute?.("title") || image?.alt || source?.textContent?.replace(/\s+/g, " ").trim() || "";
  const meta = sourceText(source, options.metaSelectors || [
    ".newstc",
    ".points",
    ".rank-points",
    ".event-date",
    ".event-countdown",
    ".playerOfTheWeekTitle"
  ]);
  return { href, image, title, meta };
}
export {
  sourceHref,
  sourceImage,
  sourceRowData,
  sourceText
};
