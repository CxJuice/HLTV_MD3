import { sourceText } from "./source.js";

export function readMiniGames(scope = document) {
  const games = new Map();
  for (const link of scope.querySelectorAll(".sidebar-minigames-wrapper > a[href]")) {
    const href = link.getAttribute("href");
    if (!href.startsWith("/game/") || games.has(href)) continue;
    const title = sourceText(link, [".timeline-minigame-header-icon-wrapper"]) ||
      href.split("/")[2].replace(/-/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
    games.set(href, title);
  }
  return games;
}
