import { createElement } from "../../foundation/element.js";
import { createTable } from "../../collections/table.js";
import { buildProfileRosterStatsCards } from "./roster-stats-cards.js";
import { buildProfileAchievementCards } from "./achievement-cards.js";

export function needsCompleteTable(source) {
  // Career grids and mobile achievement cards are decorated from rendered rows.
  // Paginating them leaves later entries without cards or badges.
  return source instanceof Element && (source.tagName === "TABLE" || source.tagName === "TBODY") &&
    Boolean(source.closest('table[data-hltv-md3-complete-render="true"],.playerProfile table.achievement-table,.playerProfile #trophiesBox table,.playerProfile #teamsBox .team-breakdown'));
}

export function createTableBudget(source, budget, complete) {
  const table = {
    remaining: 1200,
    images: 256,
    backgroundChecks: Math.max(32, budget.backgroundChecks || 0),
    onSourceChange: budget.onSourceChange,
    decorate: budget.decorate
  };
  if (!complete) return table;
  let tableRows = 0;
  let tableImages = 0;
  source.querySelectorAll("tr, img").forEach((item) => {
    if (item.localName === "tr") tableRows += 1;
    else if (item.localName === "img") tableImages += 1;
  });
  table.remaining = Math.max(1200, Math.min(12000, tableRows * 30));
  table.images = Math.max(48, Math.min(256, tableImages));
  return table;
}

export function createProfileTable(source) {
  const output = createElement("div", "md3p-data-node md3p-data-table md3p-data-table-wrap");
  output.setAttribute("role", "region");
  output.setAttribute("aria-label", source.getAttribute("aria-label") || source.querySelector(":scope > caption")?.textContent?.replace(/\s+/g, " ").trim() || "Scrollable data table");
  output.tabIndex = 0;
  const tableContent = createTable({ className: "md3p-data-semantic-table" });
  if (source.matches("#rosterBox .coach-table")) {
    tableContent.classList.add("md3p-roster-table-coach");
    output.setAttribute("aria-label", "Coach statistics");
    output.classList.add("md3p-roster-stats-component");
  } else if (source.matches("#rosterBox .players-table")) {
    tableContent.classList.add("md3p-roster-table-players");
    output.setAttribute("aria-label", "Player statistics");
    output.classList.add("md3p-roster-stats-component");
  } else if (source.matches("#achievementBox .achievement-table, #achievementsBox .achievement-table")) {
    tableContent.classList.add("md3p-achievement-table");
    output.classList.add("md3p-achievement-table-component");
    const achievementType = source.closest("#lanAchievement") ? "LAN" : "Major";
    output.setAttribute("aria-label", `${achievementType} achievement results`);
  }
  if (source.hasAttribute("aria-label")) tableContent.setAttribute("aria-label", source.getAttribute("aria-label"));
  output.append(tableContent);
  return { output, tableContent };
}

export function finishProfileTable(source, output, tableContent) {
  if (tableContent.classList.contains("md3p-achievement-table")) {
    const statsHeader = tableContent.querySelector("thead tr")?.cells?.[2];
    if (statsHeader) {
      if (!statsHeader.textContent.trim()) statsHeader.textContent = "Stats";
      statsHeader.scope = "col";
    }
  }
  if (tableContent.classList.contains("md3p-roster-table-coach") || tableContent.classList.contains("md3p-roster-table-players")) {
    const cards = buildProfileRosterStatsCards(source);
    if (cards) output.append(cards);
  } else if (tableContent.classList.contains("md3p-achievement-table")) {
    const cards = buildProfileAchievementCards(source, tableContent);
    if (cards) output.append(cards);
  }
}
