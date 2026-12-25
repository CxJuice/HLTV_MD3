import { isEventOverviewRoute } from "../../core/native-routes.js";

// Ignore transparent padding and antialiased edges. A second colour, even black
// on a white crest, should keep the original artwork.
export function monochromeTone(pixels) {
  let min = 255, max = 0, solid = 0;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 96) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    if (r > 35 && r < 220) return "";
    min = Math.min(min, r, g, b);
    max = Math.max(max, r, g, b);
    if (max - min > 28 || Math.max(r,g,b) - Math.min(r,g,b) > 12) return "";
    solid++;
  }
  if (!solid) return "";
  return min >= 220 ? "white" : max <= 35 ? "black" : "";
}

// Find the strongest coloured cluster, ignoring transparent edges and neutral outlines.
export function logoAccent(pixels) {
  const buckets = new Map();
  let best;
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] < 160) continue;
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    const chroma = Math.max(r, g, b) - Math.min(r, g, b);
    if (chroma < 32) continue;
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const group = buckets.get(key) || { weight: 0, r: 0, g: 0, b: 0 };
    group.weight += chroma;
    group.r += r * chroma;
    group.g += g * chroma;
    group.b += b * chroma;
    buckets.set(key, group);
    if (!best || group.weight > best.weight) best = group;
  }
  if (!best) return "";
  return "rgb(" + [best.r, best.g, best.b].map(channel => Math.round(channel / best.weight)).join(" ") + ")";
}

const cache = new Map();
async function sampleLogo(image, url, withAccent) {
  try {
    let source = image;
    if (!image.naturalWidth || (new URL(url).origin !== window.location.origin && !image.crossOrigin)) {
      // Keep the displayed image intact if a CDN disallows canvas access.
      source = new window.Image();
      source.crossOrigin = "anonymous";
      source.src = url;
      await source.decode();
    }
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 96 / Math.max(source.naturalWidth, source.naturalHeight));
    canvas.width = Math.max(1, Math.round(source.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(source.naturalHeight * scale));
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const tone = monochromeTone(pixels);
    return { tone, accent: withAccent && !tone ? logoAccent(pixels) : "" };
  } catch { return {}; }
}

export function logoPalette(image, url = image.currentSrc || image.src, withAccent = true) {
  // Most logos only need a black/white check. Upgrade the cached sample
  // if a portrait later requests the colour histogram for the same URL.
  const entry = cache.get(url);
  if (entry && (!withAccent || entry.withAccent)) return entry.result;
  if (!entry && cache.size >= 256) cache.delete(cache.keys().next().value);
  const result = sampleLogo(image, url, withAccent);
  cache.set(url, { withAccent, result });
  return result;
}

export function installTeamLogoContrast() {
  async function update(img) {
    const url = img.currentSrc || img.src;
    const { tone } = await logoPalette(img, url, false);
    if (tone && img.isConnected && (img.currentSrc || img.src) === url) img.dataset.md3LogoTone = tone;
  }
  // A stats list can contain thousands of hidden logos. Sample only visible
  // rows and a small margin, including rows revealed later by paging/search.
  const visible = window.IntersectionObserver && new window.IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      visible.unobserve(target);
      if (target.complete && target.naturalWidth) void update(target);
    }
  }, { rootMargin: "180px" });
  document.addEventListener("load", event => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    const url = img.currentSrc || img.src;
    delete img.dataset.md3LogoTone;
    if (!url || (!url.includes("/teamlogo/") && !img.matches(".md3n-player-art-emblem,.md3n-match-team-logo,.md3n-transfer-logo,.md3a-match-logo,[class*='team-logo'],.md3r-team-image"))) return;
    if (url.includes("/flags/") || img.matches(".flag,.newsflag")) return;
    // Only mounted UI uses the contrast filter. The hidden HLTV source can
    // load dozens of variants before the event overview has even mounted.
    if (!img.closest('[data-hltv-md3-ui="true"]') && isEventOverviewRoute(window.location.pathname)) return;
    if (visible && img.closest(".stats-section")) visible.observe(img);
    else void update(img);
  }, true);
}
