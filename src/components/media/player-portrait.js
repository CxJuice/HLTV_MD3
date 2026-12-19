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

export function themePortrait(image) {
  if (!image?.src) return;
  const url = new URL(image.src);
  const bg = url.searchParams.get("bg");
  if (url.hostname !== "img-cdn.hltv.org" || !url.pathname.startsWith("/playerbodyshot/") || !/^[a-f0-9]{6}$/i.test(bg)) return;
  const prepare = async () => {
    try {
      // Keep the signed source intact and let CSS handle all subsequent theme changes.
      const photo = new window.Image();
      photo.crossOrigin = "anonymous";
      photo.src = url.href;
      await photo.decode();
      if (image.src !== url.href || !image.isConnected) return;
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
      image.style.content = 'url("' + canvas.toDataURL() + '")';
    } catch { /* Keep the original portrait when canvas access is unavailable. */ }
  };
  if (image.complete && image.naturalWidth) void prepare();
  else image.addEventListener("load", prepare, { once: true });
}
