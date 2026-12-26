import { createStatus } from "../../communication/status.js";
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { appendFact } from "./fact.js";
import { safeProfileHref } from "../profile/model.js";
import { createActionLink } from "../../actions/button.js";
import { appendAchievements, appendAwards } from "./achievements.js";
import { nodeText } from "../../foundation/text.js";

export function createRating(source) {
  const rating = sourceText(source, ["#rating .lifetime-rating"]);
  if (!rating) return null;
  const body = document.createDocumentFragment();
  const metric = sourceText(source, ["#rating .tooltip-box"]);
  appendFact(body, metric || "Rating", rating);
  const width = source.querySelector("#rating .rating-meter")?.style.width;
  if (width?.endsWith("%")) {
    const meter = createElement("div", "md3hfp-meter");
    meter.setAttribute("aria-hidden", "true");
    const fill = createElement("div", "");
    fill.style.width = width;
    meter.append(fill);
    body.append(meter);
  }
  return body;
}

export function createAchievements(source) {
  const achievementBody = createElement("div", "md3hfp-card md3hfp-status-card");
  if (appendAchievements(achievementBody, source)) return achievementBody;
  const achievementSource = source.querySelector("#achievements .hof-player-achievements:not(.hidden)");
  const achievementText = nodeText(achievementSource);
  if (achievementText && /no achievements recorded/i.test(achievementText)) {
    achievementBody.append(createStatus({ tag: "p", className: "md3hfp-empty", label: "No player achievements are recorded yet.", kind: "status" }));
  } else if (achievementText) {
    achievementBody.append(createElement("p", "md3hfp-card-copy", achievementText));
  } else {
    achievementBody.append(createStatus({ tag: "p", className: "md3hfp-empty", label: "No achievement data available.", kind: "status" }));
  }
  return achievementBody;
}

export function createTrophies(source) {
  const trophySource = source.querySelector(".hof-trophy-section .legacy-btn")?.closest(".hof-trophy-section") || source.querySelector(".hof-trophy-section:has(.hof-faded)");
  const trophyInfo = sourceText(trophySource, [".hof-faded"]);
  const trophyCard = createElement("div", "md3hfp-card md3hfp-status-card");
  appendAwards(trophyCard, source);
  if (trophyInfo || !trophyCard.childElementCount) trophyCard.append(createElement("p", "md3hfp-card-copy", trophyInfo || "No trophy data available."));
  const legacySource = trophySource?.querySelector("a.legacy-btn[href]");
  const legacyHref = legacySource ? safeProfileHref(legacySource.getAttribute("href")) : "";
  if (legacyHref) trophyCard.append(createActionLink(legacyHref, "md3hfp-action", nodeText(legacySource) || "View legacy stats", { primary: false, compact: false }));
  return trophyCard;
}
