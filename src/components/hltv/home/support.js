import { sourceImage, sourceText } from "../../../data/source.js";
import { readMiniGames } from "../../../data/mini-games.js";
import { themePortrait } from "../../media/player-portrait.js";
import { buildModule, addList } from "../module.js";
import { populateHomeResults } from "./result.js";
import { createList } from "../../collections/list.js";
import { buildHomeEvent } from "./event.js";
import { buildHomeGallery } from "./gallery.js";
import { buildHomePlayerOfWeek } from "./player-of-week.js";
import { createActionLink } from "../../actions/button.js";
import { appendHomeTransfers } from "./transfers.js";

function appendWorldRanking(support, rankingAside) {
  if (!rankingAside) return;
  const rows = Array.from(rankingAside.querySelectorAll(".col-box.rank")).slice(0, 5).map((source) => {
    const team = source.querySelector('a[href*="/team/"]');
    return {
      href: team?.getAttribute("href") || "",
      image: sourceImage(source, ".teamImg.day-only, .team-logo, img:not(.night-only)"),
      title: sourceText(source, ['a[href*="/team/"]']),
      description: sourceText(source, [".rankNum"])
    };
  }).filter((item) => item.href && item.title);
  if (rows.length) {
    const module = buildModule("World ranking", "/ranking/teams", "Full ranking", "md3n-ranking-module");
    addList(module, rows, "ranking");
    support.append(module.section);
  }
}

function appendEvents(support, eventAside) {
  if (!eventAside) return;
  const rows = Array.from(eventAside.querySelectorAll(".col-box-con > .event")).slice(0, 5).map(buildHomeEvent).filter(Boolean);
  if (rows.length) {
    const module = buildModule("Events", "/calendar", "Calendar", "md3n-events-module");
    const list = createList({ tag: "div", className: "md3n-list" });
    rows.forEach((row) => list.append(row));
    module.content.append(list);
    support.append(module.section);
  }
}

function appendFplRanking(support, fplAside) {
  if (!fplAside) return;
  const fplHref = fplAside.querySelector("h1 a")?.getAttribute("href") || "/ranking/players";
  const rows = Array.from(fplAside.querySelectorAll(".fpl-player")).slice(0, 5).map((source) => ({
    href: source.getAttribute("href") || "",
    image: sourceImage(source, ".fpl-avatar", 48),
    title: sourceText(source, [".text-ellipsis"]),
    description: sourceText(source, [".fpl-rank"])
  })).filter((item) => item.href && item.title);
  if (rows.length) {
    const module = buildModule("FPL ranking", fplHref, "Complete ranking", "md3n-fpl-module");
    addList(module, rows, "player");
    module.content.querySelectorAll("img.md3n-row-image").forEach(image => {
      image.classList.add("md3-portrait-backdrop");
      themePortrait(image);
    });
    support.append(module.section);
  }
}

function appendActivity(support, activityAside) {
  if (!activityAside) return;
  // HLTV supplies normal and pro-only discussions together, even on a hidden source rail.
  const pro = document.documentElement.classList.contains("promode");
  const rows = Array.from(activityAside.querySelectorAll(".activitylist > a"))
    .filter(row => !row.matches(pro ? ".no-promode" : ".promode-only") && !row.matches(".hidden,[hidden]") && getComputedStyle(row).display !== "none")
    .map((source) => ({
      category: Array.from(source.classList).find(name => name.endsWith("Cat")) || "",
      href: source.getAttribute("href") || "",
      title: sourceText(source, [".topic"]) || source.textContent.replace(/\s*\d+\s*$/, "").trim(),
      meta: source.textContent.match(/\d+\s*$/)?.[0] || ""
    })).filter((item) => item.href && item.title);
  if (rows.length) {
    const module = buildModule("Recent activity", "/forums", "Open forums", "md3n-activity-module");
    addList(module, rows.slice(0, 20), "activity");
    support.append(module.section);
  }
}

export function appendHomeSupport(support, badges) {
  const results = Array.from(document.querySelectorAll(".rightCol .result-box"));
  if (results.length) {
    const module = buildModule("Recent results", "/results", "All results", "md3n-result-module");
    const list = createList({ tag: "div", className: "md3n-list md3n-results-list" });
    if (populateHomeResults(module, list, results, badges)) support.append(module.section);
  }
  const leftAsides = Array.from(document.querySelectorAll(".leftCol aside"));
  const findAside = (pattern) => leftAsides.find((aside) => pattern.test(aside.querySelector("h1")?.textContent || ""));
  const rankingAside = leftAsides.find(aside => aside.querySelector(".col-box.rank"));
  appendWorldRanking(support, rankingAside);
  appendEvents(support, findAside(/^EVENTS$/i));
  appendFplRanking(support, findAside(/FPL RANKING/i));
  const rightAsides = Array.from(document.querySelectorAll(".right2Col aside"));
  const activityAside = rightAsides.find((aside) => /RECENT ACTIVITY/i.test(aside.querySelector(".recent-activity h1")?.textContent || ""));
  const transferAside = rightAsides.find((aside) => /TOP 30 TRANSFERS/i.test(aside.querySelector("h1")?.textContent || ""));
  appendActivity(support, activityAside);
  appendHomeTransfers(support, transferAside);
  const galleryAside = findAside(/GALLERIES/i);
  const galleryCard = buildHomeGallery(galleryAside?.querySelector(".col-box-con > .col-box"));
  if (galleryCard) {
    const module = buildModule("Gallery spotlight", "/galleries", "All galleries", "md3n-gallery-module");
    module.content.append(galleryCard);
    support.append(module.section);
  }
  const playerAside = leftAsides.find((aside) => aside.querySelector("a.playerOfTheWeekContainer"));
  const playerCard = buildHomePlayerOfWeek(playerAside?.querySelector("a.playerOfTheWeekContainer"));
  if (playerCard) {
    const module = buildModule("Player of the week", "/stats/leaderboards", "Player stats", "md3n-player-module");
    module.content.append(playerCard);
    support.append(module.section);
  }
  const games = readMiniGames();
  if (games.size) {
    const module = buildModule("Mini games", null, null, "md3n-game-module");
    for (const [href, title] of games) {
      module.content.append(createActionLink(href, "md3n-game-link", "Play " + title));
    }
    support.append(module.section);
  }
}
