import { createElement } from "../components/foundation/element.js";
import { mountStatsSection } from "../components/hltv/stats/section.js";
import { dataAnchor } from "../components/navigation/link.js";
import { installUserscriptStyle } from "../core/styles.js";
import styles from "../components/hltv/stats/player.css";

function statsHeader(source, tools, title) {
  const hero = createElement("header", "md3ts-hero md3sp-header");
  const heading = createElement("div", "md3ts-copy");
  const context = tools?.querySelector(".context-item-name")?.textContent.trim();
  const overview = source.querySelector(".context-tabs a[href]");
  const player = overview?.getAttribute("href")?.match(/^\/stats\/players\/(\d+)(?:\/([^/?#]+))?/);
  const name = context || player?.[2] || "Player";
  const isCompare = source.classList.contains("stats-player-compare");
  const active = source.querySelector(".context-tabs .selected")?.textContent.trim();
  const label = title || (isCompare ? "Player comparison" : overview ? name : "Counter-Strike statistics");
  if (overview) heading.append(createElement("span", "md3ts-kicker", active || "Player statistics"));
  heading.append(createElement("h1", "", label));
  hero.append(heading);
  if (player) {
    const href = source.querySelector('a[href^="/player/"]')?.getAttribute("href") ||
      "/player/" + player[1] + (player[2] ? "/" + player[2] : "");
    hero.append(dataAnchor(href, "md3ts-profile", "Player profile"));
  }
  if (tools) {
    const toggle = createElement("button", "md3ts-toggle", "Stats tools");
    toggle.type = "button";
    toggle.setAttribute("aria-controls", tools.id);
    toggle.setAttribute("aria-expanded", String(!tools.hidden));
    toggle.addEventListener("click", () => {
      tools.hidden = !tools.hidden;
      toggle.setAttribute("aria-expanded", String(!tools.hidden));
    });
    hero.append(toggle);
  }
  return hero;
}

function decorateStats(source) {
  source.classList.add("md3sp-content");
  for (const link of source.querySelectorAll(".pagination-prev,.pagination-next")) {
    link.setAttribute("aria-label", link.classList.contains("pagination-prev") ? "Previous page" : "Next page");
    if (!link.hasAttribute("href")) link.setAttribute("aria-disabled", "true");
  }
  for (const tab of source.querySelectorAll(".stats-top-menu .tabs")) {
    tab.style.setProperty("--tab-count", String(tab.children.length));
  }
}

export function mountStatistics(rootId, label, header = statsHeader, decorate = decorateStats) {
  const style = createElement("style", "", styles);
  style.id = "hltv-md3-player-stats-styles";
  mountStatsSection(rootId, label, header, decorate);
  installUserscriptStyle(style);
}

export function rebuildStatsPlayerPage() {
  mountStatistics("hltv-md3-player-stats-root", "Player statistics");
}

export function mountStatsOverview() {
  mountStatistics("hltv-md3-stats-root", "Statistics");
}

export { statsHeader, decorateStats };
