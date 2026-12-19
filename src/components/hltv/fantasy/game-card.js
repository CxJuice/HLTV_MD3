import { sourceHref, sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createIcon } from "../../foundation/svg.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
function buildFantasyGameCard(source) {
  const href = sourceHref(source);
  if (!href) return null;
  const game = source.querySelector(".game");
  const title = sourceText(source, [".game-name"]) || "Fantasy game";
  const finished = Boolean(game?.classList.contains("finished-event"));
  const live = !finished && (Boolean(game?.matches(".live-event") || game?.querySelector(".game-live,.live-btn")) || /\blive\b/i.test(source.textContent));
  const card = dataAnchor(href, "md3fant-game-card");
  const logo = sourceImage(source, ".game-left img");
  if (logo) appendDataImage(card, logo, "md3fant-event-logo", title);
  const copy = createElement("span", "md3fant-game-copy");
  copy.append(createElement("strong", "md3fant-game-title", title));
  const winner = sourceText(source, [".winners"]);
  const state = live ? "Live now" : finished ? winner ? "Winner · " + winner : "Completed" : "Upcoming";
  copy.append(createElement("span", "md3fant-game-state" + (live ? " is-live" : ""), state));
  card.append(copy);
  const arrow = createElement("span", "md3fant-game-arrow");
  arrow.append(createIcon("m9 6 6 6-6 6-1.4-1.4 4.6-4.6-4.6-4.6Z"));
  card.append(arrow);
  return card;
}
export {
  buildFantasyGameCard
};
