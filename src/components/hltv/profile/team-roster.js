import { setPortraitTeam } from "../../media/player-portrait.js";
import { appendPlayerPortrait } from "../../media/portrait-placeholder.js";
import { createElement } from "../../foundation/element.js";
import { safeProfileHref } from "./model.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
function buildProfileTeamRoster(source) {
  const players = Array.from(source?.querySelectorAll('.bodyshot-team > a[href*="/player/"]') || []);
  if (!players.length) return null;
  const roster = createElement("section", "md3p-team-roster");
  const header = createElement("header", "md3p-team-roster-header");
  header.append(
    createElement("h2", "md3p-data-heading", "Current roster"),
    createElement("span", "md3p-team-roster-count", `${players.length} players`)
  );
  const grid = createElement("div", "md3p-team-roster-grid");
  setPortraitTeam(grid, source, source.querySelector('.profile-team-container img:not(.night-only)'));
  players.forEach((player) => {
    const href = safeProfileHref(player.getAttribute("href"));
    if (!href) return;
    const name = sourceText(player, [".nickname-container .bold", ".player-nick"]) || player.getAttribute("title") || "Player";
    const role = player.querySelector(".role-pill")?.getAttribute("title")?.trim() || "";
    const portrait = sourceImage(player, ".bodyshot-team-img", 400);
    const flag = sourceImage(player, ".playerFlagName .flag", 32);
    const card = dataAnchor(href, "md3p-team-player-card", "");
    card.setAttribute("aria-label", name);
    const art = createElement("span", "md3p-team-player-art md3-portrait-backdrop");
    appendPlayerPortrait(art, portrait, "md3p-team-player-image", portrait?.alt || "Image of " + name, "eager");
    const copy = createElement("span", "md3p-team-player-copy");
    const identity = createElement("span", "md3p-team-player-identity");
    if (flag) appendDataImage(identity, flag, "md3p-team-player-flag", "");
    identity.append(createElement("strong", "md3p-team-player-name", name));
    copy.append(identity);
    if (role) copy.append(createElement("span", "md3p-team-role", role));
    card.append(art, copy);
    grid.append(card);
  });
  if (!grid.childElementCount) return null;
  roster.append(header, grid);
  return roster;
}
export {
  buildProfileTeamRoster
};
