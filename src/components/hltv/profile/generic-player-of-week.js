import { setPortraitTeam, themePortrait } from "../../media/player-portrait.js";
import { sourceHref, sourceImage, sourceText } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildGenericPlayerOfWeek(source) {
  if (!source) return null;
  const href = sourceHref(source);
  const playerNode = source.querySelector("img.playerOfTheWeekBodyshot, .playerOfTheWeekBodyshot img");
  const teamNode = source.querySelector("img.playerOfTheWeekLogo, .playerOfTheWeekLogo img");
  const player = playerNode ? sourceImage(playerNode, null, 200) : null;
  const team = teamNode ? sourceImage(teamNode, null, 96) : null;
  const name = sourceText(source, [".playerOfTheWeekPlayerName"]) || player?.alt || "Player of the week";
  const category = sourceText(source, [".playerOfTheWeekCategory"]) || "Player of the week";
  const stat = sourceText(source, [".playerOfTheWeekData"]);
  const metric = sourceText(source, [".playerOfTheWeekTitle"]);
  const card = dataAnchor(href, "md3p-player-week-card");
  const art = createElement("span", "md3p-player-week-art md3-portrait-backdrop");
  setPortraitTeam(art, source, teamNode);
  if (team) appendDataImage(art, team, "md3p-player-week-emblem md3-portrait-crest", "");
  if (player) themePortrait(appendDataImage(art, player, "md3p-player-week-photo", ""));
  const details = createElement("span", "md3p-player-week-details");
  details.append(createElement("strong", "md3p-player-week-name", name), createElement("span", "md3p-player-week-category", category));
  const statBlock = createElement("span", "md3p-player-week-stat");
  statBlock.append(createElement("strong", "", stat || "—"), createElement("span", "", metric));
  card.append(art, details, statBlock);
  return card;
}
export {
  buildGenericPlayerOfWeek
};
