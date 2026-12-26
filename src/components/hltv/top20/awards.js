import { placementLabel } from "../placement.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { createActionLink } from "../../actions/button.js";
import { appendDataImage } from "../../media/image.js";
import { extractQuotedNickname } from "./extract-quoted-nickname.js";
import { createCard } from "../../containment/card.js";
import { nodeText } from "../../foundation/text.js";

function appendRewatch(actions, source, compact) {
  const url = source?.querySelector("button[data-video-link]")?.dataset.videoLink;
  const href = url?.trim() && safeProfileHref(url);
  if (!href) return;
  const className = compact ? "md3t-text-action" : "md3t-action is-tonal";
  const rewatch = createActionLink(href, className, "Rewatch", { primary: false, compact });
  rewatch.target = "_blank";
  rewatch.rel = "noopener noreferrer";
  actions.append(rewatch);
}

function appendPodium(heading, sourceHeader, sourceRows, year) {
  const topThree = Array.from(sourceHeader?.querySelectorAll("img.top20-award-card-bodyshot") || []).slice(0, 3);
  if (!topThree.length) return;
  const podium = createElement("div", "md3t-podium");
  podium.setAttribute("aria-label", year ? `${year} top three players` : "Current top three players");
  topThree.forEach((sourceImageNode, index) => {
    const alt = sourceImageNode.alt || `Player ${index + 1}`;
    const matchingRow = sourceRows.find((row) => Array.from(row.querySelectorAll("img")).some((image) => image.alt === alt));
    const matchingLink = matchingRow?.querySelector("a[href]");
    const href = matchingLink && safeProfileHref(matchingLink.getAttribute("href"));
    const card = createElement(href ? "a" : "article", "md3t-podium-card");
    if (href) card.href = href;
    const rank = createElement("span", "md3t-podium-rank");
    rank.append(placementLabel(index + 1));
    const portrait = createElement("span", "md3t-podium-art");
    const data = sourceImage(sourceImageNode, null, 180);
    if (data) appendDataImage(portrait, data, "md3t-podium-photo", alt);
    const copy = createElement("span", "md3t-podium-copy");
    copy.append(createElement("strong", "md3t-podium-name", extractQuotedNickname(alt)), createElement("span", "md3t-podium-full-name", alt));
    card.append(rank, portrait, copy);
    podium.append(card);
  });
  heading.append(podium);
}

export function createTop20Header(sourceHeader, sourceRows, routeYear) {
  const titleSource = sourceHeader?.querySelector(".top20-header-title-full-list, .top20-header-title");
  const embeddedYear = titleSource?.textContent.match(/\b20\d{2}\b/)?.[0] || sourceText(sourceHeader, [".top20-header-year"]);
  const year = routeYear || embeddedYear || "";
  const heading = createElement("header", "md3t-hero");
  const titleRow = createElement("div", "md3t-title-row");
  const titleCopy = createElement("div", "md3t-title-copy");
  titleCopy.append(
    createElement("h1", "md3t-title", "HLTV TOP 20"),
    createElement("p", "md3t-subtitle", routeYear ? `The ${year} Player of the Year rankings` : "A history of HLTV’s annual player rankings")
  );
  titleRow.append(titleCopy);
  const actions = createElement("nav", "md3t-actions");
  actions.setAttribute("aria-label", "Top 20 links");
  const sourceLinks = Array.from(sourceHeader?.querySelectorAll("a[href]") || []);
  sourceLinks.forEach((item) => {
    const href = safeProfileHref(item.getAttribute("href"));
    if (!href) return;
    const label = nodeText(item) || "Open";
    actions.append(createActionLink(href, "md3t-action", label, { primary: false, compact: false }));
  });
  appendRewatch(actions, sourceHeader, false);
  if (routeYear && !sourceLinks.some((item) => /\/players\/top20\/?$/.test(item.getAttribute("href") || ""))) {
    actions.prepend(createActionLink("/players/top20", "md3t-action", "Top 20 overview", { primary: false, compact: false }));
  }
  titleRow.append(actions);
  heading.append(titleRow);
  appendPodium(heading, sourceHeader, sourceRows, year);
  return heading;
}

function createWinner(winnerSource) {
  const winner = createCard({ tag: "article", className: "md3t-card md3t-winner-card" });
  const winnerYear = sourceText(winnerSource, [".top20-award-card-year"]) || "Previous year";
  winner.append(createElement("h3", "md3t-winner-year", winnerYear));
  const winnerActions = createElement("div", "md3t-winner-actions");
  winnerSource.querySelectorAll(".top20-award-links a[href]").forEach((linkSource) => {
    const href = safeProfileHref(linkSource.getAttribute("href"));
    if (href) winnerActions.append(createActionLink(href, "md3t-text-action", nodeText(linkSource), { primary: false, compact: true }));
  });
  appendRewatch(winnerActions, winnerSource, true);
  if (winnerActions.childElementCount) winner.append(winnerActions);
  const portraits = createElement("div", "md3t-winner-portraits");
  Array.from(winnerSource.querySelectorAll(".top20-award-card-bodyshot")).slice(0, 3).forEach((sourcePortrait) => {
    const data = sourceImage(sourcePortrait, null, 96);
    if (!data) return;
    const place = createElement("span", "md3t-winner-place");
    appendDataImage(place, data, "md3t-winner-photo", data.alt);
    place.append(placementLabel(portraits.childElementCount + 1));
    portraits.append(place);
  });
  if (portraits.childElementCount) winner.append(portraits);
  return winner;
}

export function appendWinners(root, source) {
  const winners = source.querySelectorAll(".top20-award-card");
  if (!winners.length) return;
  const winnersSection = createElement("section", "md3t-winners-section");
  winnersSection.append(createElement("h2", "md3t-section-title", "Previous winners"));
  const winnersGrid = createElement("div", "md3t-winners-grid");
  for (const winner of winners) winnersGrid.append(createWinner(winner));
  winnersSection.append(winnersGrid);
  root.append(winnersSection);
}
