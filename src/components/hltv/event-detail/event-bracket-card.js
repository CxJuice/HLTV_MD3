import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { buildEventJsonBracket } from "./event-json-bracket.js";
function buildEventBracketCard(source) {
  const fromJson = buildEventJsonBracket(source);
  if (fromJson) return fromJson;
  const bracket = createElement("section", "md3ed-bracket-block");
  const title = sourceText(source, [".slotted-bracket-header .name"]) || "Bracket";
  bracket.append(createElement("h3", "md3ed-bracket-title", title));
  const rounds = createElement("div", "md3ed-rounds");
  Array.from(source.querySelectorAll(".slotted-bracket .round")).forEach((roundSource, roundIndex) => {
    const round = createElement("section", "md3ed-round");
    const title = createElement('h4', 'md3ed-round-title', sourceText(roundSource, [':scope > .round-header']) || 'Matches');
    const number = createElement('span', 'md3ed-round-index', String(roundIndex + 1).padStart(2, '0'));
    number.setAttribute('aria-hidden', 'true'); title.prepend(number); round.append(title);
    const matches = createElement("div", "md3ed-round-matches");
    Array.from(roundSource.querySelectorAll(":scope > .slots > .slot-wrapper")).forEach((slot) => {
      const matchSource = slot.querySelector(".match");
      if (!matchSource) return;
      const teams = Array.from(matchSource.querySelectorAll(":scope > .team")).slice(0, 2);
      if (!teams.length) return;
      const match = createElement("div", "md3ed-match");
      const matchLink = matchSource.querySelector('a[href*="/matches/"]');
      if (matchLink) match.classList.add("is-linkable");
      teams.forEach((teamSource) => {
        const team = createElement("div", "md3ed-match-team");
        const image = sourceImage(teamSource, ".team-image:not(.night-only), .team-image, img", 36);
        if (image) appendDataImage(team, image, "md3ed-team-logo", "");
        const name = sourceText(teamSource, [".team-name"]) || "Team";
        team.append(createElement("span", "md3ed-team-name", name));
        const result = sourceText(teamSource, [".result"]);
        if (result) team.append(createElement("strong", "md3ed-team-score", result));
        if (teamSource.classList.contains("winner")) team.classList.add("is-winner");
        match.append(team);
      });
      const live = sourceText(slot, [".header .live"]);
      if (live) match.prepend(createElement("span", "md3ed-live-label", live));
      if (matchLink) {
        const link = dataAnchor(matchLink.getAttribute("href"), "md3ed-match-link");
        link.append(match);
        matches.append(link);
      } else matches.append(match);
    });
    if (matches.childElementCount) {
      round.append(matches);
      rounds.append(round);
    }
  });
  if (!rounds.childElementCount) return buildEventJsonBracket(source);
  bracket.append(rounds);
  return bracket;
}
export {
  buildEventBracketCard
};
