import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { buildTransferTeamNode } from "./transfer-team-node.js";
function buildTransferRecord(source) {
  const playerImageSource = source.querySelector(".transfer-player-image");
  const playerLinkSource = source.querySelector(".transfer-player-image-container[href]");
  const movementSource = source.querySelector(".transfer-movement");
  const playerTextSource = movementSource?.querySelector('a[href*="/player/"]');
  const playerName = sourceText(playerTextSource, ["b"]) || playerTextSource?.textContent?.trim() || playerImageSource?.alt || "Player";
  const playerHref = safeProfileHref(playerLinkSource?.getAttribute("href") || playerTextSource?.getAttribute("href") || "");
  const image = sourceImage(playerImageSource || source, playerImageSource ? null : "img", 96);
  const record = createElement("article", "md3t-record");
  const identity = playerHref ? dataAnchor(playerHref, "md3t-identity") : createElement("div", "md3t-identity");
  const portrait = createElement("span", "md3t-portrait");
  if (image) appendDataImage(portrait, image, "md3t-player-image", image.alt || playerName);
  else portrait.append(createElement("span", "md3t-player-initial", playerName.slice(0, 1).toUpperCase()));
  identity.append(portrait);
  const playerCopy = createElement("span", "md3t-player-copy");
  playerCopy.append(createElement("strong", "md3t-player-nick", playerName));
  if (playerImageSource?.alt && playerImageSource.alt !== playerName) playerCopy.append(createElement("span", "md3t-player-full-name", playerImageSource.alt));
  identity.append(playerCopy);
  const sides = Array.from(source.querySelectorAll(".transfer-teams-container > .transfer-team-container")).map(buildTransferTeamNode);
  const route = createElement("div", "md3t-route");
  if (sides[0]) route.append(sides[0]);
  if (sides.length > 1) route.append(createElement("span", "md3t-route-arrow", "→"));
  if (sides[1]) route.append(sides[1]);
  const detail = createElement("div", "md3t-detail");
  const movement = createElement("div", "md3t-movement");
  if (movementSource) {
    Array.from(movementSource.childNodes).forEach((node) => {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.nodeValue) movement.append(document.createTextNode(node.nodeValue));
        return;
      }
      if (!(node instanceof Element)) return;
      if (node.matches("a[href]")) {
        const href = safeProfileHref(node.getAttribute("href"));
        movement.append(href ? dataAnchor(href, "md3t-movement-link", node.textContent.replace(/\s+/g, " ").trim()) : createElement("span", "", node.textContent.replace(/\s+/g, " ").trim()));
      } else {
        movement.append(document.createTextNode(node.textContent || ""));
      }
    });
  }
  if (!movement.textContent.trim()) movement.textContent = sourceText(source, [".transfer-text"]) || playerName;
  detail.append(movement);
  const dateSource = source.querySelector(".transfer-date");
  let timestamp;
  if (dateSource) {
    const date = createElement("time", "md3t-date", dateSource.textContent.replace(/\s+/g, " ").trim());
    const unix = Number(dateSource.getAttribute("data-unix"));
    if (Number.isFinite(unix) && unix > 0) date.dateTime = new Date(unix).toISOString();
    timestamp = date;
  }
  record.append(identity, route, detail);
  return { record, timestamp, date: dateSource?.textContent.replace(/\s+/g, " ").trim() || "Other transfers" };
}
export {
  buildTransferRecord
};
