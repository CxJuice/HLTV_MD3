import { pageListen } from "../../../core/resources.js";
import { isNationalTeam } from "../../../data/national-team.js";
import { appendDataImage } from "../../media/image.js";
import { cachedCrest, rememberCrest, flushCrests } from "../../media/crest-cache.js";
import { requestPageText } from "../../../core/data-client.js";

const teamCells = "td.teamCol-teams-overview, td.factor-team";
const teamId = link => link?.getAttribute("href")?.match(/^\/stats\/teams\/(\d+)\//)?.[1];
const pending = new Map();

// Team tables only contain flags. The corresponding player list supplies
// both logo variants, keyed by the same team ID even when names change.
function indexTeams(scope) {
  const seen = new Set();
  for (const link of scope.querySelectorAll('a[href^="/stats/teams/"]')) {
    const id = teamId(link);
    if (!id || seen.has(id)) continue;
    const image = link.querySelector('img[src*="/teamlogo/"]:not(.night-only)');
    if (!image) continue;
    seen.add(id);
    // Read the signed attributes directly. No image measurements or srcset parsing.
    rememberCrest(id, { src: image.getAttribute("src"), darkSrc: link.querySelector("img.night-only")?.getAttribute("src") });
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
  for (const key of ["event", "startDate", "endDate", "csVersion"]) {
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

export function createStatsTeamLogos() {
  let section;
  async function sync() {
    const source = section;
    if (!source?.isConnected || !document.documentElement.hasAttribute("data-hltv-md3-team-logos")) return;
    indexTeams(source);
    const cells = source.querySelectorAll(teamCells);
    if (!cells.length) return;
    const missing = [];
    for (const cell of cells) {
      const flag = cell.querySelector("img.flag");
      const link = cell.querySelector('a[href^="/stats/teams/"]');
      const id = teamId(link);
      if (!flag || !id || isNationalTeam(link.textContent, flag)) continue;
      const logo = cachedCrest(id);
      if (logo) showLogo(flag, logo);
      else missing.push({ flag, id, link });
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
      const logo = cachedCrest(id);
      if (logo) showLogo(flag, logo);
    }
  }
  pageListen(document, "md3-team-logos", sync);
  return source => {
    section = source;
    void sync();
  };
}
