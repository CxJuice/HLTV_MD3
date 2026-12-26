import { placementLabel } from "../placement.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { appendDataImage } from "../../media/image.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { nodeText } from "../../foundation/text.js";

function createTeamGroup(cell) {
  const teamGroup = createElement("span", "md3t-team-group");
  cell?.querySelectorAll("a[href]").forEach((teamSource) => {
    const teamHref = safeProfileHref(teamSource.getAttribute("href"));
    if (!teamHref) return;
    const teamName = teamSource.querySelector("img[alt]")?.alt || teamSource.title || teamSource.textContent.trim() || "Team";
    const team = dataAnchor(teamHref, "md3t-team-link");
    appendDataImage(team, sourceImage(teamSource, "img", 32), "md3t-team-logo", "");
    team.append(teamName);
    teamGroup.append(team);
  });
  return teamGroup;
}

function createRankedPlayer(row, index) {
  const cells = row.children;
  const playerCell = cells[0];
  const playerSource = playerCell?.querySelector("a[href]");
  const playerImage = sourceImage(playerCell, "img:not(.flag)", 72);
  const playerHref = playerSource && safeProfileHref(playerSource.getAttribute("href"));
  const card = createElement("article", "md3t-year-row");
  card.setAttribute("role", "listitem");
  const rankText = nodeText(cells[2]) || `#${index + 1}`;
  const rank = createElement("span", "md3t-year-rank");
  rank.append(placementLabel(rankText));
  card.append(rank);
  const identity = playerHref ? dataAnchor(playerHref, "md3t-player-identity") : createElement("span", "md3t-player-identity");
  if (playerImage) appendDataImage(identity, playerImage, "md3t-player-photo", "");
  const names = createElement("span", "md3t-player-copy");
  const nickname = sourceText(playerSource, [".top20-year-playernick"]) || nodeText(playerSource) || playerImage?.alt || "Player";
  const realName = sourceText(playerSource, [".top20-year-playername"]);
  names.append(createElement("strong", "md3t-player-nickname", nickname));
  if (realName) names.append(createElement("span", "md3t-player-real-name", realName));
  identity.append(names);
  card.append(identity);
  const teamGroup = createTeamGroup(cells[1]);
  if (teamGroup.childElementCount) card.append(teamGroup);
  return card;
}

export function createYearRanking(year, sourceRows) {
  const rankingSection = createCard({ tag: "section", className: "md3t-card md3t-year-ranking" });
  rankingSection.append(createElement("h2", "md3t-section-title", `${year} rankings`));
  const rankingList = createElement("div", "md3t-year-list");
  rankingList.setAttribute("role", "list");
  sourceRows.forEach((row, index) => rankingList.append(createRankedPlayer(row, index)));
  rankingSection.append(rankingList);
  return rankingSection;
}
