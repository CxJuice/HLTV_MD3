import { localMatchTime } from "./local-match-time.js";
import { matchDataCache, matchScoreboardExpansion, pageState } from "../../../core/page-state.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { matchScoreboardIsExpanded } from "./match-scoreboard-is-expanded.js";
// The day and event lists can share a match but only one has the native pin.
const pinsByList = new WeakMap();
export function indexMatchPins(list) {
  const pins = new Map();
  for (const button of list.querySelectorAll("[data-match-pin-btn]")) {
    const id = button.closest(".match-wrapper")?.dataset.matchId;
    if (id) pins.set(id, button);
  }
  pinsByList.set(list, pins);
}
function collectMatchData(source) {
  if (!source) return null;
  const cached = matchDataCache.get(source);
  const pin = source.querySelector("[data-match-pin-btn]") || pinsByList.get(source.closest(".matches-v4"))?.get(source.dataset.matchId);
  const pinned = source.dataset.pinned === "true" || pin?.closest(".match-wrapper")?.dataset.pinned === "true" || Boolean(pin?.querySelector(".fa-thumb-tack-filled"));
  if (cached && cached.pin === pin && cached.pinned === pinned) return cached;
  const anchor = source.querySelector("a.match-info[href], a.match-teams[href], a.match-top[href], a.match-no-info[href]");
  const eventNode = source.querySelector(".match-event");
  const info = source.querySelector(".match-info");
  const teamNodes = Array.from(source.querySelectorAll(".match-teams .match-team")).slice(0, 2);
  const scoreNodes = Array.from(source.querySelectorAll(".match-team-livescore .match-team-score")).slice(0, 2);
  const sourceActions = source.querySelector(".match-btn-wrapper");
  const scoreboard = sourceActions?.querySelector(".expand-match-btn");
  const data = {
    id: source.dataset.matchId || "",
    placeholder: sourceText(source, [".match-no-info"]),
    href: anchor?.getAttribute("href") || "",
    live: source.getAttribute("live") === "true",
    event: eventNode?.getAttribute("data-event-headline") || eventNode?.textContent?.replace(/\s+/g, " ").trim() || "Counter-Strike",
    eventLogo: sourceImage(eventNode, ".match-event-logo.day-only, .match-event-logo:not(.night-only), img:not(.night-only)"),
    stage: sourceText(source, [".match-stage:not(.matches-events-list-hide)"]),
    state: sourceText(info, [".match-meta-live"]) || localMatchTime(source)?.time || sourceText(info, [".match-time"]),
    format: sourceText(info, [".match-meta:not(.match-meta-live)"]),
    teams: teamNodes.map((team) => ({
      name: sourceText(team, [".match-teamname"]) || sourceText(team, ["img"]),
      image: sourceImage(team, ".match-team-logo.day-only, .match-team-logo:not(.night-only), img:not(.night-only)"),
      score: scoreNodes[teamNodes.indexOf(team)]?.textContent?.replace(/\s+/g, " ").trim() || ""
    })),
    stars: source.querySelectorAll(".match-rating .fa-star:not(.faded)").length,
    pinned,
    pin,
    scoreboard,
    scoreboardExpanded: matchScoreboardExpansion.has(source) ? matchScoreboardExpansion.get(source) : matchScoreboardIsExpanded(scoreboard),
    analytics: sourceActions?.querySelector(".match-analytics-btn[href]")
  };
  matchDataCache.set(source, data);
  return data;
}
function matchDateFromSection(section) {
  if (!section) return "";
  const explicit = section.getAttribute("data-date") || section.dataset.calendarDay || "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(explicit)) return explicit;
  const title = section.querySelector(":scope > .matches-list-headline, .event-headline, .matches-list-headline")?.textContent || "";
  return title.match(/\b\d{4}-\d{2}-\d{2}\b/)?.[0] || "";
}
function isMatchDateInSelectedRange(value) {
  if (!pageState.selectedMatchDateRange.start) return true;
  if (!value) return false;
  const end = pageState.selectedMatchDateRange.end || pageState.selectedMatchDateRange.start;
  return value >= pageState.selectedMatchDateRange.start && value <= end;
}
function matchStartMinutes(source) {
  const value = localMatchTime(source)?.time || sourceText(source, [".match-time", ".matchTime", ".middleExtra"]);
  const match = value.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b/);
  return match ? Number(match[1]) * 60 + Number(match[2]) : Number.POSITIVE_INFINITY;
}
function formatMatchCalendarDate(value) {
  const [year, month, day] = (value || "").split("-").map(Number);
  if (!year || !month || !day) return value || "";
  return new Date(year, month - 1, day, 12).toLocaleDateString(void 0, { month: "short", day: "numeric", year: "numeric" });
}
function shiftMatchCalendarMonth(value, amount) {
  const [year, month] = (value || "").split("-").map(Number);
  if (!year || !month) return value;
  const shifted = new Date(year, month - 1 + amount, 1, 12);
  return shifted.getFullYear() + "-" + String(shifted.getMonth() + 1).padStart(2, "0");
}
export {
  collectMatchData,
  formatMatchCalendarDate,
  isMatchDateInSelectedRange,
  matchDateFromSection,
  matchStartMinutes,
  shiftMatchCalendarMonth
};
