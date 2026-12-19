import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { safeProfileHref } from "./model.js";
function buildProfileAchievementCards(sourceTable, renderedTable = null) {
  const cardSourceTable = renderedTable || sourceTable;
  const rows = Array.from(cardSourceTable?.querySelectorAll("tbody tr") || []).filter((row) => row.cells.length >= 3);
  if (!rows.length) return null;
  const cards = createElement("div", "md3p-achievement-mobile-cards");
  cards.setAttribute("role", "list");
  rows.forEach((row) => {
    const cells = Array.from(row.cells);
    const hasTeam = cells.length >= 4;
    const [placementCell] = cells;
    const teamCell = hasTeam ? cells[1] : null;
    const eventCell = hasTeam ? cells[2] : cells[1];
    const statsCell = hasTeam ? cells[3] : cells[2];
    const eventLink = eventCell?.querySelector("a[href]");
    const statsLink = statsCell?.querySelector("a[href]");
    const card = createCard({ tag: "article", className: "md3p-achievement-mobile-card", label: void 0 });
    card.setAttribute("role", "listitem");
    if (teamCell) card.classList.add("has-team");
    const placement = placementCell?.querySelector(".achievement")?.textContent.replace(/\s+/g, " ").trim() || placementCell?.textContent.replace(/\s+/g, " ").trim() || "Placement";
    const rank = createElement("span", "md3p-achievement-placement", placement);
    if (placementCell?.dataset.medal) {
      rank.classList.add("md3p-medal");
      rank.dataset.medal = placementCell.dataset.medal;
    }
    card.append(rank);
    if (teamCell) {
      const teamAnchor = teamCell.querySelector("a[href]");
      if (teamAnchor) {
        const team = teamAnchor.cloneNode(true);
        team.classList.add("md3p-achievement-team");
        team.querySelector(".md3p-data-div")?.classList.add("md3p-achievement-team-logo-wrap");
        team.querySelectorAll("img").forEach((image) => image.classList.add("md3p-achievement-team-logo"));
        card.append(team);
      }
    }
    const title = eventLink?.textContent.replace(/\s+/g, " ").trim() || "Tournament";
    const event = dataAnchor(safeProfileHref(eventLink?.getAttribute("href")), "md3p-achievement-event", title);
    card.append(event);
    if (statsLink) {
      const stats = dataAnchor(safeProfileHref(statsLink.getAttribute("href")), "md3p-achievement-stats", "Stats");
      stats.setAttribute("aria-label", `Stats for ${title}`);
      card.append(stats);
    }
    cards.append(card);
  });
  return cards;
}
export {
  buildProfileAchievementCards
};
