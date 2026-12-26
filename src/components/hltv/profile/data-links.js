import { createElement } from "../../foundation/element.js";
import { decorateProfileSubnavControl } from "./decorate-profile-subnav-control.js";
import { dataAnchor } from "../../navigation/link.js";
import { safeProfileHref } from "./model.js";

// A match can arrive without the surrounding statistics grid (or its heading).
export function buildPlayerMatch(source, budget, depth, renderChild) {
  const href = safeProfileHref(source.getAttribute("href"));
  const text = selector => source.querySelector(selector)?.textContent.replace(/\s+/g, " ").trim() || "";
  const team = source.querySelector(".playerpage-matchbox-team");
  const opponent = text(".playerpage-matchbox-team") || team?.querySelector("img")?.alt;
  const event = text(".playerpage-matchbox-bottom");
  const score = text(".playerpage-match-result");
  const time = text(".playerpage-match-time");
  const date = text(".playerpage-match-date");
  if (!href || !opponent || !(score || time || date)) return null;

  const row = dataAnchor(href, "md3p-data-link md3p-player-match-card md3p-player-fixture");
  row.classList.add(score ? "is-completed" : "is-upcoming");
  if (source.matches(".won-matchbox")) row.classList.add("is-win");
  if (source.matches(".lost-matchbox")) row.classList.add("is-loss");

  const crest = createElement("span", "md3p-fixture-crest");
  for (const img of team.querySelectorAll("img")) {
    const logo = renderChild(img, budget, depth + 1);
    if (!logo) continue;
    logo.alt = "";
    logo.addEventListener("error", () => logo.remove(), { once: true });
    crest.append(logo);
    break;
  }
  const copy = createElement("span", "md3p-fixture-copy");
  const name = createElement("span", "md3p-fixture-team");
  name.append(createElement("span", "md3p-fixture-vs", text(".playerpage-vs") || "vs"), " ", opponent);
  copy.append(name);
  if (event) copy.append(createElement("span", "md3p-fixture-event", event));
  const details = createElement("span", "md3p-fixture-meta");
  details.append(createElement("span", "md3p-fixture-value", score || time || date));
  const secondary = score ? text(".playerpage-match-rating") : time && date;
  if (secondary) details.append(createElement("span", "md3p-fixture-detail", secondary));
  row.title = [opponent, event, score || [date, time].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  row.append(crest, copy, details);
  return row;
}

// Only roster links use timeline classes. Avoid scanning the full subtree
// of every roster wrapper, table cell and image.
function decorateRosterLink(source, output) {
  const normalizedText = source.textContent.replace(/\s+/g, " ").trim();
  const normalizedAxisText = normalizedText.replace(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?=(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))/gi, "$1 ");
  const monthTokens = normalizedAxisText.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi) || [];
  const axisRemainder = normalizedAxisText.replace(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi, "").replace(/\b(?:Last year|All time)\b/gi, "").replace(/['’]?\d{2,4}/g, "").replace(/[\s|·,–—-]/g, "");
  const isRosterTimelineAxis = monthTokens.length >= 8 && normalizedAxisText.length <= 180 && !/roster timeline|maps played|days in team|transfers from|parts ways with/i.test(axisRemainder);
  if (isRosterTimelineAxis) {
    output.classList.add("md3p-roster-timeline-axis");
    return;
  }
  const playerLinks = source.querySelectorAll('a[href*="/player/"]');
  const isRosterTimelineEntry = playerLinks.length === 1 && /maps played/i.test(normalizedText) && /days in team/i.test(normalizedText);
  const isRosterTimelineNav = playerLinks.length >= 5 && playerLinks.length <= 12 && normalizedText.length <= 300 && !/maps played|days in team|transfers from|parts ways with/i.test(normalizedText);
  if (isRosterTimelineEntry) output.classList.add("md3p-roster-timeline-entry");
  if (isRosterTimelineNav) output.classList.add("md3p-roster-timeline-nav");
}

export function createProfileLink(source, isRosterSource) {
  // An inactive chevron without an href must not turn into a self-link.
  if (source.matches(".pagination-prev,.pagination-next") && !source.getAttribute("href")) return null;
  // Older editorial content still points to the retired /ranking landing page.
  const href = source.origin === 'https://www.hltv.org' && source.pathname === '/ranking'
    ? '/ranking/teams' + source.search + source.hash
    : safeProfileHref(source.getAttribute("href"));
  const className = source.matches(".sticker-container") ? "md3p-data-link md3p-sticker-card" : "md3p-data-link";
  const output = href ? dataAnchor(href, className) : createElement("span", "md3p-data-inline");
  if (isRosterSource && /^(?:open\s+link)$/i.test(source.getAttribute("aria-label") || source.getAttribute("title") || "")) {
    output.classList.add("md3p-roster-transfer-action");
  }
  decorateProfileSubnavControl(source, output);
  if (source.matches(".calendar-day")) output.classList.add("md3p-team-calendar-day");
  if (source.matches(".calendar-day.calendar-blank")) output.classList.add("is-empty");
  if (source.matches(".md3p-source-event-team-list")) output.classList.add("md3p-event-team-list");
  if (isRosterSource) decorateRosterLink(source, output);
  if (source.matches(".brainbriefing-block-heading")) output.classList.add("md3p-team-briefing-item-heading");
  if (source.matches(".subTab-newsArticle")) output.classList.add("md3p-team-news-item");
  if (source.matches('.moreButton,.moreButton-container > a')) output.classList.add('md3p-section-action');
  if (href && source.getAttribute("target") === "_blank") output.rel = "noopener noreferrer";
  return output;
}
