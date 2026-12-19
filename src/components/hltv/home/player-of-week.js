import { setPortraitTeam, themePortrait } from "../../media/player-portrait.js";
import { sourceHref, sourceImage, sourceText } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildHomePlayerOfWeek(source) {
  if (!source) return null;
  const href = sourceHref(source);
  const playerImageNode = source.querySelector("img.playerOfTheWeekBodyshot, .playerOfTheWeekBodyshot img");
  const teamImageNode = source.querySelector("img.playerOfTheWeekLogo, .playerOfTheWeekLogo img");
  const playerImage = playerImageNode ? sourceImage(playerImageNode, null, 200) : null;
  const teamImage = teamImageNode ? sourceImage(teamImageNode, null, 96) : null;
  const playerName = sourceText(source, [".playerOfTheWeekPlayerName"]) || playerImage?.alt || "Player of the week";
  const category = sourceText(source, [".playerOfTheWeekCategory"]) || "Player of the week";
  const stat = sourceText(source, [".playerOfTheWeekData"]);
  const metric = sourceText(source, [".playerOfTheWeekTitle"]);
  const card = dataAnchor(href, "md3n-player-card");
  const art = createElement("span", "md3n-player-art md3-portrait-backdrop");
  const details = createElement("span", "md3n-player-details");
  const identity = createElement("span", "md3n-player-identity");
  if (teamImage) {
    const watermark = appendDataImage(identity, teamImage, "md3n-player-art-emblem", "");
    if (watermark) {
      watermark.setAttribute("aria-hidden", "true");
      if (watermark.complete && watermark.naturalWidth === 0) watermark.remove();
      else watermark.addEventListener("error", () => watermark.remove(), { once: true });
    }
  }
  setPortraitTeam(art, source, teamImageNode);
  if (playerImage) themePortrait(appendDataImage(art, playerImage, "md3n-player-photo", ""));
  identity.append(createElement("strong", "md3n-player-name", playerName));
  details.append(identity);
  if (category.toLowerCase() !== "player of the week") details.append(createElement("span", "md3n-player-category", category));
  const statBlock = createElement("span", "md3n-player-stat");
  statBlock.append(createElement("strong", "", stat || "—"), createElement("span", "", metric));
  card.append(art, details, statBlock);
  return card;
}
export {
  buildHomePlayerOfWeek
};
