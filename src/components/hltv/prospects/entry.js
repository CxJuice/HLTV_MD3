import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { placementLabel } from "../placement.js";
import { nodeText } from "../../foundation/text.js";

function createRank(rankCell, playerHref, index, isMissed) {
  const rank = sourceText(rankCell, [".prospects-rank"]);
  const movementSource = rankCell?.querySelector(".prospects-movement");
  const movementSymbol = sourceText(movementSource, [".prospects-movement-symbol"]);
  const movementPlaces = sourceText(movementSource, [".prospects-movement-places"]);
  const movementText = nodeText(movementSource);
  const movementLabel = movementSymbol ? `${movementSymbol}${movementPlaces}` : /new/i.test(movementText) ? "NEW" : "";
  const movementClass = movementSymbol.includes("▲") ? " is-up" : movementSymbol.includes("▼") ? " is-down" : movementLabel === "NEW" ? " is-new" : "";
  const rankWrap = createElement("div", "md3pros-rank-wrap");
  const rankLink = playerHref ? dataAnchor(playerHref, "md3pros-rank") : createElement("span", "md3pros-rank");
  if (isMissed) rankLink.textContent = rank;
  else rankLink.append(placementLabel(rank || String(index + 1)));
  rankWrap.append(rankLink);
  if (movementLabel) rankWrap.append(createElement("span", "md3pros-movement" + movementClass, movementLabel));
  return rankLink.textContent ? rankWrap : null;
}

function createIdentity(playerCell, playerLinkSource, playerHref, countryFlag) {
  const nickname = sourceText(playerCell, [".prospects-nick"]) || nodeText(playerLinkSource) || "Prospect";
  const realName = sourceText(playerCell, [".prospects-realname"]);
  const playerPortrait = sourceImage(playerCell, ".prospects-picture", 64);
  const identity = createElement(playerHref ? "a" : "div", "md3pros-player");
  if (playerHref) identity.href = playerHref;
  const art = createElement("span", "md3pros-player-art");
  if (playerPortrait) appendDataImage(art, playerPortrait, "md3pros-player-photo", playerPortrait.alt || nickname);
  else art.append(createElement("span", "md3pros-player-initials", nickname.slice(0, 2).toUpperCase()));
  const copy = createElement("span", "md3pros-player-copy");
  const nickLine = createElement("span", "md3pros-nick-line");
  if (countryFlag) appendPlayerFlag(nickLine, countryFlag, "md3pros-flag");
  nickLine.append(createElement("strong", "md3pros-nickname", nickname));
  copy.append(nickLine);
  if (realName) copy.append(createElement("span", "md3pros-realname", realName));
  identity.append(art, copy);
  return identity;
}

function createMetadata(teamCell, age) {
  const teamLinkSource = teamCell?.querySelector("a[href]");
  const teamHref = teamLinkSource ? safeProfileHref(teamLinkSource.getAttribute("href")) : "";
  const teamLogo = sourceImage(teamCell, ".prospects-team-logo", 48);
  const teamName = nodeText(teamCell) || "No team";
  const metadata = createElement("div", "md3pros-meta");
  const team = createElement(teamHref ? "a" : "span", "md3pros-team");
  if (teamHref) team.href = teamHref;
  if (teamLogo && !/noLogo\.svg/i.test(teamLogo.src)) appendDataImage(team, teamLogo, "md3pros-team-logo", "");
  team.append(createElement("span", "md3pros-team-name", teamName));
  metadata.append(team);
  if (age) metadata.append(createElement("span", "md3pros-age", `${age} yrs`));
  return metadata;
}

export function createProspectEntry(rowSource, index, isMissed = false) {
  const rankCell = rowSource.querySelector(".prospects-td-rank");
  const playerCell = rowSource.querySelector(".prospects-td-player");
  const teamCell = rowSource.querySelector(".prospects-td-team");
  const playerLinkSource = playerCell?.querySelector("a[href]");
  const playerHref = playerLinkSource ? safeProfileHref(playerLinkSource.getAttribute("href")) : "";
  const countryFlag = sourceImage(playerCell, ".prospects-flag", 36);
  const country = countryFlag?.alt || "";
  const age = sourceText(rowSource, [".prospects-td-age"]);
  const card = createElement("article", "md3pros-entry" + (isMissed ? " is-missed" : ""));
  card.dataset.country = country.toLocaleLowerCase();
  const rank = createRank(rankCell, playerHref, index, isMissed);
  if (rank) card.append(rank);
  card.append(createIdentity(playerCell, playerLinkSource, playerHref, countryFlag), createMetadata(teamCell, age));
  return { card, country };
}
