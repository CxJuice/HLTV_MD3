import { createElement } from "../../foundation/element.js";
import { createPillAction } from "../../actions/button.js";
import { sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { renderProfileDataNode } from "./data-node.js";
function buildProfileTransferHistory(source) {
  const sourceRows = Array.from(source.querySelectorAll(":scope > .transfer-row"));
  if (!sourceRows.length) return null;
  const component = createElement("div", "md3p-transfer-history");
  const list = createElement("div", "md3p-transfer-grid");
  const more = createPillAction({ label: "Show more transfer events", className: "md3p-more-button md3p-transfer-more", primary: false, compact: false });
  more.type = "button";
  let cursor = 0;
  const buildTeamChip = (sourceTeam) => {
    const image = sourceImage(sourceTeam, ".transfer-team-logo:not(.night-only)", 40) || sourceImage(sourceTeam, ".transfer-team-logo", 40);
    const href = sourceTeam.matches("a[href]") ? safeProfileHref(sourceTeam.getAttribute("href")) : null;
    const label = sourceTeam.querySelector(".transfer-team-no-team")?.textContent.replace(/\s+/g, " ").trim() || image?.alt || sourceTeam.getAttribute("title") || sourceTeam.textContent.replace(/\s+/g, " ").trim() || "Team";
    const chip = href ? dataAnchor(href, "md3p-transfer-team", "") : createElement("span", "md3p-transfer-team");
    if (image) appendDataImage(chip, image, "md3p-transfer-team-logo", label);
    chip.append(createElement("span", "md3p-transfer-team-name", label));
    const status = sourceTeam.querySelector(".transfer-team-status")?.textContent.replace(/\s+/g, " ").trim();
    if (status) chip.append(createElement("span", "md3p-transfer-status", status));
    return chip;
  };
  const buildEntry = (sourceRow) => {
    const entry = createElement("article", "md3p-transfer-entry");
    const sourceMovement = sourceRow.querySelector(".transfer-movement");
    const playerLink = sourceMovement?.querySelector('a[href*="/player/"]');
    const playerHref = safeProfileHref(playerLink?.getAttribute("href"));
    const playerName = playerLink?.textContent.replace(/\s+/g, " ").trim() || sourceRow.querySelector(".transfer-player-image")?.alt.replace(/\s+/g, " ").trim() || "Player";
    const playerImage = sourceImage(sourceRow, ".transfer-player-image", 80);
    const identity = createElement("div", "md3p-transfer-player");
    if (playerHref && playerImage) {
      const avatar = dataAnchor(playerHref, "md3p-transfer-avatar", "");
      appendDataImage(avatar, playerImage, "md3p-transfer-avatar-image", playerImage.alt || playerName);
      identity.append(avatar);
    }
    if (playerHref) identity.append(dataAnchor(playerHref, "md3p-transfer-player-name", playerName));
    else identity.append(createElement("strong", "md3p-transfer-player-name", playerName));
    const dateText = sourceRow.querySelector(".transfer-date")?.textContent.replace(/\s+/g, " ").trim();
    const date = createElement("time", "md3p-transfer-date", dateText || "");
    const movement = sourceMovement ? renderProfileDataNode(sourceMovement, { remaining: 40, images: 2 }) : null;
    movement?.classList.add("md3p-transfer-movement");
    const route = createElement("div", "md3p-transfer-route");
    const teams = Array.from(sourceRow.querySelectorAll(".transfer-teams-container > .transfer-team-container"));
    teams.forEach((sourceTeam, index) => {
      if (index) route.append(createElement("span", "md3p-transfer-arrow", "→"));
      route.append(buildTeamChip(sourceTeam));
    });
    entry.append(identity, date);
    if (movement) entry.append(movement);
    if (route.childElementCount) entry.append(route);
    return entry;
  };
  const appendNextPage = () => {
    const next = sourceRows.slice(cursor, cursor + 18);
    next.forEach((row) => list.append(buildEntry(row)));
    cursor += next.length;
    const remaining = sourceRows.length - cursor;
    more.textContent = remaining > 0 ? `Show ${remaining} more transfer events` : "All transfer events shown";
    more.hidden = remaining <= 0;
  };
  appendNextPage();
  more.addEventListener("click", appendNextPage);
  component.append(list, more);
  return component;
}
export {
  buildProfileTransferHistory
};
