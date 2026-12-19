import {createListItem} from "../../collections/list-item.js";
import { createElement } from "../../foundation/element.js";
import { createList } from "../../collections/list.js";
import { location } from "../../../core/navigation.js";
import { isHiddenThemeVariant } from "./model.js";
import { sourceImage } from "../../../data/source.js";
function buildProfileMatchTable(sourceTable) {
  const output = createElement("div", "md3p-profile-match-list");
  let group = null;
  let rows = null;
  const ensureGroup = () => {
    if (group) return;
    group = createElement("section", "md3p-profile-match-group");
    rows = createList({ tag: "ul", className: "md3p-profile-match-rows" });
    group.append(rows);
    output.append(group);
  };
  const buildTeam = (sourceSide, side) => {
    const nameSource = sourceSide?.querySelector(".team-name");
    const name = nameSource?.textContent.replace(/\s+/g, " ").trim() || "";
    const teamLink = createElement("a", `md3p-profile-match-team is-${side}`);
    const href = nameSource?.getAttribute("href") || sourceSide?.querySelector('a[href*="/team/"]')?.getAttribute("href");
    if (href) teamLink.href = new URL(href, location.href).href;
    if (name) teamLink.setAttribute("aria-label", name);
    const sourceLogo = Array.from(sourceSide?.querySelectorAll(".team-logo-container img.team-logo") || []).find((image) => !isHiddenThemeVariant(image) && getComputedStyle(image).display !== "none");
    const logoData = sourceLogo ? sourceImage(sourceLogo, null, 28) : null;
    const logo = logoData?.src ? createElement("img", "md3p-profile-match-logo") : null;
    if (logo) {
      logo.src = logoData.src;
      logo.alt = logoData.alt || name;
      logo.loading = "lazy";
      logo.decoding = "async";
    }
    const label = createElement("span", "md3p-profile-match-team-name", name || logoData?.alt || "Team");
    if (side === "home") {
      teamLink.append(label);
      if (logo) teamLink.append(logo);
    } else {
      if (logo) teamLink.append(logo);
      teamLink.append(label);
    }
    return teamLink;
  };
  const sourceRows = Array.from(sourceTable.children || []).flatMap((section) => Array.from(section.rows || []));
  sourceRows.forEach((sourceRow) => {
    if (sourceRow.classList.contains("event-header-cell")) {
      group = createElement("section", "md3p-profile-match-group");
      rows = createList({ tag: "ul", className: "md3p-profile-match-rows" });
      const eventSource = sourceRow.querySelector('a[href*="/events/"]');
      const eventTitle = eventSource?.textContent.replace(/\s+/g, " ").trim();
      if (eventTitle) {
        const heading = createElement("h4", "md3p-profile-match-event");
        const link = createElement("a", "", eventTitle);
        link.href = new URL(eventSource.getAttribute("href"), location.href).href;
        heading.append(link);
        group.append(heading);
      }
      group.append(rows);
      output.append(group);
      return;
    }
    if (!sourceRow.classList.contains("team-row")) return;
    ensureGroup();
    const cells = Array.from(sourceRow.cells || []);
    const dateText = cells[0]?.textContent.replace(/\s+/g, " ").trim() || "";
    const teamCell = sourceRow.querySelector(".team-center-cell") || cells[1];
    const sides = Array.from(teamCell?.querySelectorAll(":scope > .team-flex") || []);
    const scoreSource = teamCell?.querySelector(".score-cell");
    const scoreText = scoreSource?.textContent.replace(/\s+/g, "") || "–";
    const home = buildTeam(sides[0], "home");
    const away = buildTeam(sides[1], "away");
    const homeName = home.querySelector(".md3p-profile-match-team-name")?.textContent || "Team 1";
    const awayName = away.querySelector(".md3p-profile-match-team-name")?.textContent || "Team 2";
    const item = createListItem({className:"md3p-profile-match-row",label:undefined});
    item.setAttribute("aria-label", `${dateText}: ${homeName} ${scoreText} ${awayName}`);
    const date = createElement("time", "md3p-profile-match-date", dateText);
    const dateMatch = dateText.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
    if (dateMatch) date.dateTime = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`;
    const matchup = createElement("div", "md3p-profile-match-matchup");
    const score = createElement("span", "md3p-profile-match-score", scoreText);
    score.setAttribute("aria-label", `Score ${scoreText}`);
    matchup.append(home, score, away);
    const actionSource = sourceRow.querySelector(".matchpage-button, .stats-button") || cells[2]?.querySelector("a[href]");
    const action = createElement("a", "md3p-profile-match-action", actionSource?.textContent.replace(/\s+/g, " ").trim() || "Match");
    const actionHref = actionSource?.getAttribute("href");
    if (actionHref) action.href = new URL(actionHref, location.href).href;
    item.append(date, matchup, action);
    rows.append(item);
  });
  return output.childElementCount ? output : null;
}
export {
  buildProfileMatchTable
};
