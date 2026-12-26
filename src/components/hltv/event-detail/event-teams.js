import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { createPillAction } from "../../actions/button.js";
import { isDark } from "../../../core/theme.js";
import { createEventHeader } from "./event-section.js";

export function buildAttendingTeams(source) {
  const attending = source.querySelector(".teams-attending.grid");
  if (!attending) return null;
  const section = createCard({ className: "md3ed-card" });
  const titleRow = createEventHeader("Teams attending");
  const teamGrid = createElement("div", "md3ed-team-grid");
  teamGrid.id = "hltv-md3-event-lineups";
  const lineups = [];
  const preferDarkLogos = isDark();
  Array.from(attending.querySelectorAll(":scope > .team-box")).forEach((item) => {
    const teamLink = item.querySelector('a[href*="/team/"]');
    if (!teamLink) return;
    const card = createCard({ tag: "article", className: "md3ed-team-card", label: void 0 });
    const teamCardLink = dataAnchor(teamLink.getAttribute("href"), "md3ed-team-link");
    const logoSelector = preferDarkLogos ? ".logo-box .logo.night-only" : ".logo-box .logo.day-only";
    const logoNode = item.querySelector(logoSelector) || item.querySelector(".logo-box .logo, .lineup-box .logo");
    const logo = sourceImage(logoNode, null, 64);
    if (logo) appendDataImage(teamCardLink, logo, "md3ed-attending-logo", "");
    teamCardLink.append(createElement("strong", "md3ed-attending-name", sourceText(teamLink, [".text-ellipsis", ".text"]) || teamLink.textContent.trim()));
    const rankParts = [["HLTV", ".event-world-rank"], ["VRS", ".event-vrs-rank"]].map(([label, selector]) => {
      const rank = sourceText(item, [selector]);
      return rank ? `${label} ${rank}` : "";
    }).filter(Boolean);
    const ranking = rankParts.join(" · ") || sourceText(item, [".ranking", ".team-ranking", ".vrs-ranking"]) || (item.textContent.match(/#\d+[^\n]*/)?.[0] || "");
    if (ranking) teamCardLink.append(createElement("span", "md3ed-attending-rank", ranking));
    card.append(teamCardLink);
    const entrySource = item.querySelector(".event-text");
    const entryLink = entrySource?.querySelector("a[href]");
    if (entrySource?.textContent.trim()) {
      card.append(entryLink ? dataAnchor(entryLink.getAttribute("href"), "md3ed-team-entry", entrySource.textContent.trim()) : createElement("span", "md3ed-team-entry", entrySource.textContent.trim()));
    }
    const lineupSource = item.querySelector(".lineup-box");
    const playerRows = lineupSource ? Array.from(lineupSource.querySelectorAll(".player")) : [];
    const coachRows = Array.from(item.querySelectorAll(".coach-text .player"));
    if (playerRows.length || coachRows.length) lineups.push(() => {
      const lineup = createElement("div", "md3ed-lineup");
      playerRows.concat(coachRows).forEach((playerSource, index) => {
        const playerLink = playerSource.querySelector("a[href]");
        if (!playerLink) return;
        const row = createElement("div", `md3ed-lineup-player${index >= playerRows.length ? " is-coach" : ""}`);
        const flag = sourceImage(playerSource, "img.flag", 32);
        if (flag) appendPlayerFlag(row, flag, "md3ed-lineup-flag");
        const player = dataAnchor(playerLink.getAttribute("href"), "md3ed-lineup-link", playerLink.textContent.replace(/\s+/g, " ").trim());
        row.append(player);
        if (index >= playerRows.length) row.append(createElement("span", "md3ed-lineup-role", "Coach"));
        lineup.append(row);
      });
      if (lineup.childElementCount) card.append(lineup);
    });
    teamGrid.append(card);
  });
  if (teamGrid.childElementCount) {
    if (lineups.length) {
      const toggle = createPillAction({ label: "Show lineups", className: "md3ed-card-action md3ed-lineup-toggle", primary: false, compact: true });
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", teamGrid.id);
      toggle.addEventListener("click", () => {
        const expanded = (toggle.getAttribute("aria-expanded") ?? toggle.ariaExpanded) !== "true";
        toggle.setAttribute("aria-expanded", String(expanded));
        toggle.textContent = expanded ? "Hide lineups" : "Show lineups";
        if (expanded) for (const build of lineups.splice(0)) build();
        teamGrid.querySelectorAll(".md3ed-lineup").forEach((lineup) => {
          lineup.hidden = !expanded;
        });
      });
      titleRow.querySelector(".md3-card-header-actions").append(toggle);
    }
    section.prepend(titleRow);
    section.append(teamGrid);
    return section;
  }
  return null;
}
