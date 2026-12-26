import { pageListen } from "../../../core/resources.js";
import { appendDataImage } from "../../media/image.js";
import { cachedCrest, rememberCrest, flushCrests } from "../../media/crest-cache.js";
import { requestPageText } from "../../../core/data-client.js";

const teamCells = "td.teamCol-teams-overview, td.factor-team";
const teamId = link => link?.getAttribute("href")?.match(/^\/stats\/teams\/(\d+)\//)?.[1];
const pending = new Map();
const placeholders = new Map();

// Some clubs only have HLTV's own initial badge. Keep it session-local,
// giving a newly discovered full crest priority over the fallback.
export function rememberStatsCrest(id, image, night) {
  const src = image?.getAttribute("src");
  if (!id || !src) return;
  if (src.includes("/dynamic-svg/teamplaceholder?")) {
    const url = new URL(src, window.location.href);
    if (url.origin !== window.location.origin || url.pathname !== "/dynamic-svg/teamplaceholder") return;
    if (placeholders.size >= 256) placeholders.delete(placeholders.keys().next().value);
    placeholders.set(id, { src: url.href });
  } else rememberCrest(id, { src, darkSrc: night?.getAttribute("src") });
}

const statsCrest = id => cachedCrest(id) || placeholders.get(id);

// Team tables only contain flags. The corresponding player list supplies
// both logo variants, keyed by the same team ID even when names change.
function indexTeams(scope) {
  const seen = new Set();
  for (const link of scope.querySelectorAll('a[href^="/stats/teams/"]')) {
    const id = teamId(link);
    if (!id || seen.has(id)) continue;
    const image = link.querySelector('img:is([src*="/teamlogo/"],[src*="/dynamic-svg/teamplaceholder?"]):not(.night-only)');
    if (!image) continue;
    seen.add(id);
    // Read the signed attributes directly. No image measurements or srcset parsing.
    rememberStatsCrest(id, image, link.querySelector("img.night-only"));
  }
  flushCrests();
}

async function loadTeams(path) {
  // The all-time player list is several MB. Parse only the team links,
  // without constructing thousands of unrelated rows or loading their images.
  const html = await requestPageText(path, { priority: "low", timeout: 10000, ttl: 60000 });
  const template = document.createElement("template");
  const links = html.match(/<a\b[^>]*href="\/stats\/teams\/\d+\/[^"]*"[^>]*>\s*<img\b[^<]*(?:<img\b[^<]*)*<\/a>/gi);
  if (!links) return;
  template.innerHTML = links.join("");
  indexTeams(template.content);
}

function playerList(link) {
  // Filter changes can replace the table before pushState updates the URL.
  const params = new URL(link.href).searchParams;
  const query = new URLSearchParams();
  for (const key of ["event", "startDate", "endDate", "csVersion", "country", "gender", "maps"]) {
    for (const value of params.getAll(key)) query.append(key, value);
  }
  return "/stats/players" + (query.size ? "?" + query : "");
}

function showLogo(flag, logo) {
  if (flag.previousElementSibling?.classList.contains("md3sl-team-logo")) return;
  const image = appendDataImage(flag.parentElement, logo, "md3sl-team-logo", "", "auto");
  image.addEventListener("load", () => image.classList.add("ready"));
  image.addEventListener("error", () => image.remove());
  flag.before(image);
}

// Player history keeps the club crests in a mobile variant. Depending on
// the table it can precede or follow the flag, or live inside the same cell.
function rowCrest(cell, link) {
  const name = link.textContent.trim().toLowerCase();
  const images = Array.from(cell.closest("tr").querySelectorAll('img.statsLogo:is([src*="/teamlogo/"],[src*="/dynamic-svg/teamplaceholder?"])'))
    .filter(image => image.alt.trim().toLowerCase() === name);
  const src = images.find(image => !image.classList.contains("night-only"))?.src;
  if (src) return { src, lightSrc: src, darkSrc: images.find(image => image.classList.contains("night-only"))?.src };
}

export function createStatsTeamLogos(localOnly = false) {
  let section;
  async function sync() {
    const source = section;
    if (!source?.isConnected || !document.documentElement.hasAttribute("data-hltv-md3-team-logos")) return;
    if (!localOnly) indexTeams(source);
    const cells = source.querySelectorAll(localOnly ? 'table.stats-table td:has(img.flag):has(a[href^="/stats/teams/"])' : teamCells);
    if (!cells.length) return;
    const missing = [];
    for (const cell of cells) {
      const flag = cell.querySelector("img.flag");
      const link = cell.querySelector('a[href^="/stats/teams/"]');
      const id = teamId(link);
      if (!flag || !id) continue;
      const logo = (localOnly && rowCrest(cell, link)) || statsCrest(id);
      if (logo) showLogo(flag, logo);
      else if (!localOnly) missing.push({ flag, id, link });
    }
    if (!missing.length) return;
    const path = playerList(missing[0].link);
    if (!pending.has(path)) {
      pending.set(path, loadTeams(path).finally(() => pending.delete(path)));
    }
    try {
      await pending.get(path);
    } catch { return; } // Keep the original flags when offline.
    if (source !== section || !source.isConnected || !document.documentElement.hasAttribute("data-hltv-md3-team-logos")) return;
    for (const { flag, id } of missing) {
      const logo = statsCrest(id);
      if (logo) showLogo(flag, logo);
    }
  }
  pageListen(document, "md3-team-logos", sync);
  return source => {
    section = source;
    void sync();
  };
}
