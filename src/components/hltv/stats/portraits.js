import { themePortrait } from "../../media/player-portrait.js";
import { logoPalette } from "../../media/team-logo.js";

// The same colour is published on the team roster and the player's summary.
// A monochrome crest alone cannot distinguish, for example, Vitality from FURIA.
const pending = new Map();
const queue = [];
let active = 0;
let pausedUntil = 0;

function profilePath(href) {
  if (!href) return "";
  const url = new URL(href, window.location.href);
  if (url.origin !== window.location.origin) return "";
  const match = url.pathname.match(/^\/(?:stats\/)?(players?|teams?)\/(\d+)\/([\w-]+)\/?$/);
  if (!match) return "";
  return (match[1].startsWith("team") ? "/team/" : "/stats/players/") + match[2] + "/" + match[3];
}

function key(path) {
  return "hltv-md3-portrait:" + path.slice(0, path.lastIndexOf("/"));
}

function cached(path) {
  if (!path) return "";
  try {
    const entry = JSON.parse(window.sessionStorage.getItem(key(path)));
    if (entry?.expires > Date.now() && /^#[\da-f]{6}$/i.test(entry.color)) return entry.color;
  } catch { /* Storage may be disabled. */ }
  return "";
}

function remember(path, color) {
  if (!path || !/^#[\da-f]{6}$/i.test(color)) return;
  try {
    window.sessionStorage.setItem(key(path), JSON.stringify({ color, expires: Date.now() + 3600000 }));
  } catch { /* Keep the live colour even without storage. */ }
}

export function rememberStatsColor(href, source) {
  remember(profilePath(href), source?.style.getPropertyValue("--teamColor").trim());
}

// Stop after the profile header. The rest can contain several MB of match history.
async function readColor(path) {
  const response = await fetch(path, { priority: "low", signal: window.AbortSignal.timeout(6000) });
  if (response.status === 403 || response.status === 429) pausedUntil = Date.now() + 60000;
  if (!response.ok || !response.body || key(profilePath(response.url)) !== key(path)) {
    await response.body?.cancel();
    return "";
  }
  const reader = response.body.getReader();
  const decoder = new window.TextDecoder();
  const panel = path.startsWith("/team/") ? "teamProfile" : "player-summary-stat-box";
  let html = "";
  try {
    while (html.length < 160000) {
      const { value, done } = await reader.read();
      if (done) break;
      html += decoder.decode(value, { stream: true });
      if (!html.includes("--teamColor")) continue;
      const header = html.match(/<div\b[^>]*\bclass="(?:teamProfile|player-summary-stat-box)(?:\s[^"]*)?"[^>]*>/g)
        ?.find(tag => tag.includes('class="' + panel));
      if (!header) continue;
      const color = header.match(/--teamColor:\s*(#[\da-f]{6})\b/i)?.[1] || "";
      remember(path, color);
      return color;
    }
    return "";
  } finally {
    void reader.cancel().catch(() => {});
  }
}

function runQueue() {
  while (active < 2 && queue.length) {
    const { path, targets } = queue.shift();
    if (Date.now() < pausedUntil || !targets.some(({ target }) => target.isConnected)) {
      pending.delete(path);
      continue;
    }
    active++;
    readColor(path).then(color => {
      if (color) for (const { target, player } of targets) {
        if (target.isConnected) target.style.setProperty("--md3-portrait-color", color);
        if (player) remember(player, color);
      }
    }).catch(() => {}).finally(() => {
      pending.delete(path);
      active--;
      runQueue();
    });
  }
}

export function applyStatsColor(target, href, logo, playerHref) {
  const path = profilePath(href);
  const player = profilePath(playerHref);
  const color = cached(path);
  if (color) {
    target.style.setProperty("--md3-portrait-color", color);
    if (player) remember(player, color);
    return;
  }
  if (logo?.src) {
    void logoPalette(logo).then(({ accent }) => {
      if (accent && !target.style.getPropertyValue("--md3-portrait-color")) target.style.setProperty("--md3-portrait-color", accent);
    });
  }
  if (!path) return;
  if (!pending.has(path)) {
    const targets = [];
    pending.set(path, targets);
    queue.push({ path, targets });
  }
  pending.get(path).push({ target, player });
  runQueue();
}

export function decorateStatsPortraits(source) {
  const images = source.querySelectorAll('.playerPicture img, .compare-card-picture, img.md3lb-avatar');
  if (!images.length) return;
  const observer = new window.IntersectionObserver(entries => {
    for (const { target: image, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(image);
      const row = image.closest(".top-x-box, .compare-card-player, .md3lb-player");
      const team = row?.querySelector(".md3lb-team[href]");
      const player = row?.querySelector(".name[href], .compare-card-nick a[href], .md3lb-name-line[href]");
      themePortrait(image);
      applyStatsColor(image, team?.href || player?.href, row?.querySelector(".md3lb-team-logo"), team && player?.href);
    }
  });
  for (const image of images) {
    if (!image.src.includes("/playerbodyshot/")) continue;
    image.classList.add("md3-portrait-backdrop");
    observer.observe(image);
  }
}
