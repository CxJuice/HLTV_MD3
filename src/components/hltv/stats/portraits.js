import { PageIntersectionObserver } from "../../../core/resources.js";
import { requestProfileHeader, sharedIndex } from "../../../core/data-client.js";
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

const colors = sharedIndex("portrait-colors", 300, 3600000);
function key(path) {
  return path.slice(0, path.lastIndexOf("/"));
}

function cached(path) {
  const color = path && colors.get(key(path));
  return /^#[\da-f]{6}$/i.test(color) ? color : "";
}

function remember(path, color) {
  if (!path || !/^#[\da-f]{6}$/i.test(color) || cached(path) === color) return;
  colors.set(key(path), color);
  colors.flush();
}

export function rememberStatsColor(href, source) {
  remember(profilePath(href), source?.style.getPropertyValue("--teamColor").trim());
}

// Stop after the profile header. The rest can contain several MB of match history.
async function readColor(path) {
  return requestProfileHeader(path, response => parseHeader(path, response));
}
async function parseHeader(path, response) {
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
      if (!color || !targets.some(({ target }) => target.isConnected)) return;
      const current = cached(path) || color;
      remember(path, current);
      for (const { target, player } of targets) {
        if (!target.isConnected) continue;
        target.style.setProperty("--md3-portrait-color", current);
        if (player) remember(player, current);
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
      if (accent && target.isConnected && !target.style.getPropertyValue("--md3-portrait-color")) target.style.setProperty("--md3-portrait-color", accent);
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
  const observer = new PageIntersectionObserver(entries => {
    for (const { target: image, isIntersecting } of entries) {
      if (!isIntersecting) continue;
      observer.unobserve(image);
      const row = image.closest(".top-x-box, .compare-card-player, .md3lb-player");
      const team = row?.querySelector(".md3lb-team[href]");
      const player = row?.querySelector(".name[href], .compare-card-nick a[href], .md3lb-name-line[href]");
      themePortrait(image, player?.href);
      applyStatsColor(image, team?.href || player?.href, row?.querySelector(".md3lb-team-logo"), team && player?.href);
    }
  }, { rootMargin: "160px 0px" });
  for (const image of images) {
    if (!image.src.includes("/playerbodyshot/") && !image.src.includes("/player_silhouette.")) continue;
    image.classList.add("md3-portrait-backdrop");
    observer.observe(image);
  }
  return observer;
}
