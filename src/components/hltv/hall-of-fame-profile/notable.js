import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { createCard } from "../../containment/card.js";
import { nodeText } from "../../foundation/text.js";

function createLineupPlayer(playerSource) {
  const playerLink = playerSource.matches("a[href]") ? playerSource : playerSource.querySelector("a[href]");
  const href = safeProfileHref(playerLink?.getAttribute("href"));
  const playerName = sourceText(playerSource, [".player-name", ".text-ellipsis"]) || nodeText(playerLink) || nodeText(playerSource) || "Player";
  const item = createElement(href ? "a" : "div", "md3hfp-lineup-player");
  if (href) item.href = href;
  const photo = sourceImage(playerSource, ".player-img", 72);
  const photoWrap = createElement("span", "md3hfp-lineup-art");
  if (photo && !/blankplayer\.svg/i.test(photo.src)) appendDataImage(photoWrap, photo, "md3hfp-lineup-photo", photo.alt || playerName);
  else photoWrap.append(createElement("span", "md3hfp-lineup-initials", playerName.slice(0, 2).toUpperCase()));
  const copy = createElement("span", "md3hfp-lineup-copy");
  copy.append(createElement("strong", "md3hfp-lineup-name", playerName));
  const flag = sourceImage(playerSource, ".flag", 36);
  if (flag) appendPlayerFlag(copy, flag, "md3hfp-flag");
  item.append(photoWrap, copy);
  return item;
}

function appendLineup(teamCard, lineup) {
  const players = lineup?.querySelectorAll(".lineup-player");
  if (!players?.length) return;
  const lineupLabelSource = Array.from(lineup.children).find((child) => !child.matches(".lineup-player"));
  const lineupLabel = nodeText(lineupLabelSource) || "Core lineup";
  teamCard.append(createElement("p", "md3hfp-lineup-label", lineupLabel));
  const lineupGrid = createElement("div", "md3hfp-lineup-grid");
  for (const player of players) lineupGrid.append(createLineupPlayer(player));
  teamCard.append(lineupGrid);
}

function createTeamCard(teamSource, lineup) {
  const teamCard = createCard({ tag: "article", className: "md3hfp-card md3hfp-team-card" });
  const teamHead = createElement("div", "md3hfp-team-head");
  const teamName = sourceText(teamSource, [".team-logo-name .text-ellipsis", ".team-logo-name"]) || "Notable team";
  const teamLogo = sourceImage(teamSource, ".team-logo-name img:not(.night-only), img", 96);
  if (teamLogo) appendDataImage(teamHead, teamLogo, "md3hfp-team-logo", teamName);
  const teamCopy = createElement("div", "md3hfp-team-copy");
  teamCopy.append(createElement("h3", "md3hfp-card-title", teamName));
  const period = sourceText(teamSource, [".team-period"]);
  if (period) teamCopy.append(createElement("p", "md3hfp-card-subtitle", period));
  teamHead.append(teamCopy);
  teamCard.append(teamHead);
  appendLineup(teamCard, lineup);
  return teamCard;
}

function appendTournaments(notableGrid, source) {
  const tournamentSources = source.querySelectorAll("#commiteeHighlights .lineup-event");
  if (!tournamentSources.length) return;
  const eventCard = createCard({ tag: "section", className: "md3hfp-card md3hfp-event-card" });
  eventCard.append(createElement("h3", "md3hfp-card-title", "Notable tournaments"));
  const eventList = createElement("div", "md3hfp-event-list");
  tournamentSources.forEach((eventSource) => {
    const sourceAnchor = eventSource.matches("a[href]") ? eventSource : eventSource.querySelector("a[href]");
    const href = safeProfileHref(sourceAnchor?.getAttribute("href"));
    const eventImage = sourceImage(eventSource, ".event-logo-img", 72);
    const eventName = (eventImage?.alt || sourceAnchor?.textContent || eventSource.textContent || "Tournament").replace(/\s+/g, " ").replace(/\s*-\s*$/, "").trim();
    const row = createElement("div", "md3hfp-event-row");
    if (eventImage && !/noLogo\.svg/i.test(eventImage.src)) appendDataImage(row, eventImage, "md3hfp-event-logo", eventName);
    const label = href ? dataAnchor(href, "md3hfp-event-name", eventName) : createElement("span", "md3hfp-event-name", eventName);
    row.append(label);
    eventList.append(row);
  });
  eventCard.append(eventList);
  notableGrid.append(eventCard);
}

export function createNotableInfo(source) {
  const notableGrid = createElement("div", "md3hfp-notable-grid");
  const teams = source.querySelectorAll("#notableInfo .team-container");
  const lineupSources = source.querySelectorAll("#notableInfo .core-lineup-container");
  teams.forEach((teamSource, index) => {
    const lineup = lineupSources[index] || teamSource.parentElement?.querySelector(".core-lineup-container");
    notableGrid.append(createTeamCard(teamSource, lineup));
  });
  appendTournaments(notableGrid, source);
  return notableGrid.childElementCount ? notableGrid : null;
}
