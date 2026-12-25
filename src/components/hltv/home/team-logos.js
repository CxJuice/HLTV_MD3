import { cachedCrest, rememberCrest, flushCrests } from "../../media/crest-cache.js";
import { sourceImage } from "../../../data/source.js";

function nameKey(name) {
  return name?.normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
}

export function linkedTeamId(node) {
  return node.closest('a[href*="/team/"]')?.getAttribute("href").match(/\/team\/([1-9]\d*)(?:[/?#]|$)/)?.[1];
}

function scheduleTeamId(team) {
  const wrapper = team?.closest("[team1][team2]");
  if (!wrapper) return;
  const teams = wrapper.querySelectorAll(".match-team");
  if (teams.length === 2) return wrapper.getAttribute(teams[0] === team ? "team1" : "team2");
}

export function createTeamLogoIndex() {
  const byId = new Map();
  const byName = new Map();
  function add(map, key, entry) {
    if (!key) return;
    if (!map.has(key)) map.set(key, []);
    const entries = map.get(key);
    if (!entries.some(item => item.logo.src === entry.logo.src && item.id === entry.id)) entries.push(entry);
  }
  function index(scope) {
    const selector = 'img:is(.match-table-team-logo,.match-team-logo,.team-logo,.teamImg,.teamlogo,[src*="/teamlogo/"],[data-src*="/teamlogo/"])';
    for (const img of scope.querySelectorAll(selector)) {
      const team = img.closest(".match-team");
      const name = team?.querySelector(".match-teamname")?.textContent ||
        img.closest(".team-cell")?.querySelector(".team")?.textContent || img.alt || img.title;
      const logo = sourceImage(img, null, 48);
      // HLTV uses both country flags and letter shields in its team logo slots.
      if (!logo || /\/flags\//i.test(logo.src) || img.matches(".flag,.newsflag")) continue;
      if (img.matches(".night-only") && logo.lightSrc) continue;
      const id = linkedTeamId(img) || scheduleTeamId(team);
      const entry = { id, logo, placeholder: /\/teamplaceholder\b/i.test(logo.src) };
      if (id && id !== "0") {
        add(byId, id, entry);
        rememberCrest(id, logo);
      }
      add(byName, nameKey(name), entry);
      if (img.alt && img.alt !== name) add(byName, nameKey(img.alt), entry);
    }
    flushCrests();
  }
  function find(name, id, failed) {
    const usable = item => !failed.has(item.logo.src);
    const exact = byId.get(id) || [];
    const named = byName.get(nameKey(name)) || [];
    const cached = cachedCrest(id);
    const candidates = [...exact, ...(cached ? [{ id, logo: cached }] : []), ...named.filter(item => !id || !item.id || id === item.id)];
    return candidates.find(item => !item.placeholder && usable(item)) || candidates.find(usable);
  }
  return { index, find };
}
