import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText, sourceHref } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { setPortraitTeam, themePortrait } from "../../media/player-portrait.js";
import { appendDataImage } from "../../media/image.js";
import { buildModule } from "../module.js";
import { createList } from "../../collections/list.js";

function readTransfer(source, movements) {
  const link = source.querySelector('a[href*="/player/"]');
  const href = link?.getAttribute("href");
  const player = sourceImage(source, ".transfer-player-image, .transfer-player-image-container img, a[href*='/player/'] img", 128);
  const sides = Array.from(source.querySelectorAll(".transfer-team-container")).slice(0, 2).map((side) => {
    const image = sourceImage(side, "img.transfer-team-logo:not(.night-only), img:not(.night-only)", 56);
    const noTeam = !!side.querySelector(".transfer-team-no-team, .no-team");
    return {
      noTeam,
      href: noTeam ? "" : sourceHref(side),
      name: sourceText(side, [".transfer-team-no-team", ".transfer-team-name"]) || image?.alt || image?.title || "Team",
      status: sourceText(side, [".transfer-team-status"]),
      image
    };
  });
  return { href, title: link?.textContent.trim() || player?.alt || "Player transfer", image: player, sides,
    movement: sourceText(source, [".transfer-movement"]) || movements.get(href) };
}

function buildTransferRow(item) {
  const row = createElement("div", "md3n-transfer-row");
  const player = dataAnchor(item.href, "md3n-transfer-player");
  player.title = item.title;
  player.setAttribute("aria-label", item.title);
  if (item.movement) {
    row.title = item.movement;
    player.setAttribute("aria-description", item.movement);
  }
  if (item.image) themePortrait(appendDataImage(player, item.image, "md3n-transfer-avatar", ""));
  else player.textContent = item.title.slice(0, 1).toUpperCase();
  const route = createElement("span", "md3n-transfer-route");
  item.sides.forEach((side, index2) => {
    if (index2) route.append(createElement("span", "md3n-transfer-arrow", "→"));
    const team = side.href ? dataAnchor(side.href, "md3n-transfer-team") : createElement("span", "md3n-transfer-team");
    const description = [side.name,side.status].filter(Boolean).join(" · ");
    team.title = description;
    if (!side.href) team.setAttribute("role", "img");
    team.setAttribute("aria-label", description);
    if (side.noTeam) {
      team.classList.add("is-unassigned");
      team.append(createElement("span", "md3n-transfer-status", "No team"));
    } else {
      if (side.image) appendDataImage(team, side.image, "md3n-transfer-logo", "");
      else team.append(createElement("span", "md3n-transfer-initial", side.name.slice(0, 1).toUpperCase()));
      if (side.status) team.append(createElement("span", "md3n-transfer-status", side.status));
    }
    route.append(team);
  });
  if (item.image) {
    player.classList.add("md3-portrait-backdrop");
    setPortraitTeam(player, null, route.lastElementChild?.querySelector("img"));
  }
  row.append(player, route);
  return row;
}

export function appendHomeTransfers(support, transferAside) {
  if (!transferAside) return;
  const movements = new Map();
  for (const movement of document.querySelectorAll(".transfer-row .transfer-movement")) {
    const href = movement.querySelector('a[href*="/player/"]')?.getAttribute("href");
    if (href && !movements.has(href)) movements.set(href, movement.textContent.trim());
  }
  const rows = Array.from(transferAside.querySelectorAll(".transfer-row")).slice(0, 6)
    .map(source => readTransfer(source, movements))
    .filter(item => item.href && item.sides.length === 2);
  if (!rows.length) return;
  const module = buildModule("Top transfers", "/transfers", "All transfers", "md3n-transfers");
  const list = createList({ tag: "div", className: "md3n-list" });
  list.append(...rows.map(buildTransferRow));
  module.content.append(list);
  support.append(module.section);
}
