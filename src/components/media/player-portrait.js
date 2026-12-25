import { sharedIndex } from "../../core/data-client.js";
import { logoPalette } from "./team-logo.js";

export function setPortraitTeam(target, team, logo) {
  const declared = team && (team.style.getPropertyValue("--teamColor") || getComputedStyle(team).getPropertyValue("--teamColor")).trim();
  if (declared && CSS.supports("color", declared)) {
    target.style.setProperty("--md3-portrait-color", declared);
  } else if (logo?.src && !logo.src.includes("/flags/")) {
    void logoPalette(logo).then(({ accent }) => {
      if (accent) target.style.setProperty("--md3-portrait-color", accent);
    });
  }
}

// The CDN sometimes flattens the player onto a solid background. Only clear
// matching pixels reachable from the edge, leaving similar jersey details alone.
export function clearPortraitBackdrop({ data, width, height }, rgb) {
  const queue = [];
  function clear(index) {
    const i = index * 4;
    if (!data[i + 3] || Math.abs(data[i] - rgb[0]) > 5 ||
        Math.abs(data[i + 1] - rgb[1]) > 5 || Math.abs(data[i + 2] - rgb[2]) > 5) return;
    data[i + 3] = 0;
    queue.push(index);
  }
  for (let x = 0; x < width; x++) {
    clear(x);
    clear((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y++) {
    clear(y * width);
    clear(y * width + width - 1);
  }
  for (let n = 0; n < queue.length; n++) {
    const index = queue[n];
    if (index % width) clear(index - 1);
    if ((index + 1) % width) clear(index + 1);
    if (index >= width) clear(index - width);
    if (index < width * (height - 1)) clear(index + width);
  }
  return queue.length > 0 && queue.length < width * height;
}

const portraits = sharedIndex("player-portraits-v1", 240, 3600000);
const cdn = "https://img-cdn.hltv.org/playerbodyshot/";
const processed = new Map();
let flush;

function preparePortrait(url, bg) {
  if (processed.has(url.href)) return processed.get(url.href);
  const task = (async () => {
    const photo = new window.Image();
    photo.crossOrigin = "anonymous";
    photo.src = url.href;
    await photo.decode();
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 400 / Math.max(photo.naturalWidth, photo.naturalHeight));
    canvas.width = Math.round(photo.naturalWidth * scale);
    canvas.height = Math.round(photo.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const rgb = bg.match(/../g).map(hex => Number.parseInt(hex, 16));
    if (!clearPortraitBackdrop(pixels, rgb)) return;
    ctx.putImageData(pixels, 0, 0);
    return canvas.toDataURL();
  })().catch(() => null);
  processed.set(url.href, task);
  if (processed.size > 12) processed.delete(processed.keys().next().value);
  void task.then(data => {
    if (!data && processed.get(url.href) === task) processed.delete(url.href);
  });
  return task;
}

export function themePortrait(image, href = image?.closest?.("a[href]")?.href) {
  if (!image) return;
  const id = href && new URL(href, window.location.href).pathname.match(/^\/(?:stats\/)?players?\/(\d+)(?:\/|$)/)?.[1];
  const cached = id && portraits.get(id);
  // A different signed URL from the current response always takes priority.
  if (cached?.startsWith?.(cdn) && (!image.src || image.src.includes("/player_silhouette."))) {
    const original = image.src;
    image.addEventListener("error", () => {
      if (image.src === cached && original) image.src = original;
    }, { once: true });
    image.src = cached;
  }
  if (!image.src?.startsWith(cdn)) return;
  const url = new URL(image.src);
  const bg = url.searchParams.get("bg");
  const prepare = async () => {
    if (image.src !== url.href || !image.isConnected) return;
    if (id && url.href !== cached) {
      portraits.set(id, url.href);
      if (!flush) flush = window.setTimeout(() => { flush = 0; portraits.flush(); }, 50);
    }
    if (!/^[a-f0-9]{6}$/i.test(bg)) return;
    const data = await preparePortrait(url, bg);
    if (data && image.src === url.href && image.isConnected) image.style.content = 'url("' + data + '")';
  };
  if (image.complete && image.naturalWidth) void prepare();
  else image.addEventListener("load", prepare, { once: true });
}
