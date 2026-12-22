import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { nodeText } from "../../foundation/text.js";
import { matchRound } from "./match-round.js";
function buildMatchEventContext(columns) {
  const native = columns.querySelector(".matchSidebarEvent");
  if (!native) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-event-context", label: void 0 });
  section.append(createElement("h2", "md3md-card-title", "Event"));
  const event = native.querySelector(".matchSidebarEventHeader");
  const heading = dataAnchor(event?.getAttribute("href"), "md3md-stats-team md3md-text-link");
  const logo = sourceImage(event, ".matchSidebarEventLogo", 36);
  if (logo) appendDataImage(heading, logo, "md3md-small-logo", "");
  const eventName = sourceText(event, [".matchSidebarEventName"]);
  heading.append(createElement("span", "", eventName));
  section.append(heading);
  const facts = createElement("div", "md3md-event-facts");
  native.querySelectorAll(".matchSidebarDataContainer").forEach((item) => {
    const info = createElement(item.matches("a") ? "a" : "div", "md3md-event-fact");
    if (item.matches("a")) info.href = item.getAttribute("href");
    info.append(createElement("span", "", sourceText(item, [".matchSidebarInfo"])));
    const value = createElement("strong", "", sourceText(item, [".matchSidebarData"]));
    // Each team container can include light and dark variants of one logo.
    const containers = item.querySelectorAll(".matchSidebarTeamImgContainer");
    const teams = containers.length ? containers : item.querySelectorAll(".matchSidebarTeamImg");
    if (teams.length) {
      value.replaceChildren();
      teams.forEach((image) => {
        const data = sourceImage(image, null, 20);
        if (data) appendDataImage(value, data, "md3md-context-team-logo", data.alt);
      });
      value.append(createElement("span", "", sourceText(item, [".matchSidebarTeamNumber"])));
    }
    info.append(value);
    facts.append(info);
  });
  section.append(facts);
  [["Previous in event", ".previousInEvent"], ["Next in event", ".nextInEvent"]].forEach(([label, selector]) => {
    const match = native.querySelector(selector);
    if (!match) return;
    const link = dataAnchor(match.getAttribute("href"), "md3md-neighbor-match");
    link.append(createElement("small", "", label));
    const names = Array.from(match.querySelectorAll(".teamrow .team")).map(nodeText).filter(Boolean);
    const scores = Array.from(match.querySelectorAll("[data-livescore-maps-won-for]")).map(nodeText);
    const round = matchRound(sourceText(match, [".placeholderrow"]), eventName);
    const description = names.length === 2 ? names.join(" vs. ") : round || names[0];
    if (!description) return;
    if (round && names.length < 2) link.classList.add("md3md-neighbor-round");
    link.append(createElement("span", "", description));
    if (scores.length === 2 && match.querySelector(".matchover")) link.append(createElement("strong", "", scores.join(" : ")));
    section.append(link);
  });
  section.append(dataAnchor("/matches", "md3md-action", "More matches ↗"));
  return section;
}
export {
  buildMatchEventContext
};
