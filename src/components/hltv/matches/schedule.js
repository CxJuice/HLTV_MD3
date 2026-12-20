import { localMatchTime } from "./local-match-time.js";
import { pageState } from "../../../core/page-state.js";
import { createElement } from "../../foundation/element.js";
import { matchFilterOptionCount } from "./match-filter-option-count.js";
import { matchDateFromSection, indexMatchPins } from "./model.js";
import { buildMatchListSection } from "./match-list-section.js";
import { sortMatchesForSchedule } from "./sort-matches-for-schedule.js";
import { sourceText } from "../../../data/source.js";
import { createButton } from "../../actions/button.js";
import { syncMatchFilterCopies } from "./sync-match-filter-copies.js";
import { clearMatchesDateRange } from "./refresh-matches-calendar.js";
function buildEmptySchedule(filterCard, source) {
  const selected = Array.from(filterCard?.querySelectorAll(".md3m-checkbox") || []).filter(control => control.checked);
  const { start, end } = pageState.selectedMatchDateRange;
  const filters = selected.map(control => control.dataset.optionLabel);
  if (start) filters.push(end && end !== start ? start + " – " + end : start);
  const empty = createElement("section", "md3m-empty");
  const message = filters.length ? "No matches found. Active filters: " + filters.join(", ") : "No matches are listed right now.";
  empty.append(createElement("span", "", message));
  if (filters.length) {
    const reset = createButton({variant: "tonal", className: "md3m-show-all", label: "Show all matches"});
    reset.addEventListener("click", () => {
      const root = empty.closest("#hltv-md3-matches-root");
      if (start) clearMatchesDateRange(root, source);
      if (selected.length) {
        const clear = filterCard.querySelector(".md3m-clear-all");
        if (clear) clear.click();
        else selected.forEach(control => control.click());
      } else {
        root?.querySelector(".md3m-schedule")?.replaceWith(buildMatchesSchedule(source));
      }
    });
    empty.append(reset);
  }
  return empty;
}
function buildMatchesSchedule(source) {
  indexMatchPins(source);
  pageState.matchCardsBySource = /* @__PURE__ */ new WeakMap();
  const filterCard = document.querySelector("#hltv-md3-matches-root .md3m-filter-card");
  if (filterCard) {
    syncMatchFilterCopies(filterCard, source);
    const allRows = Array.from(source.querySelectorAll(".match-wrapper"));
    for (const control of filterCard.querySelectorAll(".md3m-checkbox")) {
      const input = source.querySelector("#" + CSS.escape(control.dataset.sourceFilterId));
      if (!input) continue;
      const count = matchFilterOptionCount(allRows, input);
      control.setAttribute("aria-label", control.dataset.optionLabel + ", " + count + (count === 1 ? " match" : " matches"));
      control.closest("label").querySelector(".md3m-filter-option-count").textContent = String(count);
    }
  }
  const schedule = createElement("div", "md3m-schedule");
  const standardDays = Array.from(source.querySelectorAll(".matches-list-wrapper .matches-list-section"));
  const eventPageDays = standardDays.length ? [] : Array.from(source.querySelectorAll(".matches-list-wrapper .matches-event-wrapper:not(.for-you)")).filter((day) => day.querySelector(".zone-entry-wrapper .match-wrapper"));
  const datesByMatchId = /* @__PURE__ */ new Map();
  [...standardDays, ...eventPageDays].forEach((day) => {
    const dayDate = matchDateFromSection(day);
    if (!dayDate) return;
    day.querySelectorAll(".match-wrapper").forEach((row) => {
      if (row.dataset.matchId) datesByMatchId.set(row.dataset.matchId, dayDate);
    });
  });
  const today = source.querySelector(".calendar-dates .calendar-day.today[data-calendar-day]")?.dataset.calendarDay || "";
  const matchDate = (row) => localMatchTime(row)?.day || matchDateFromSection(row.closest(".matches-list-section, .matches-event-wrapper")) || datesByMatchId.get(row.dataset.matchId || "") || (row.closest(".liveMatchesSection") ? today : "");
  const liveHeadline = source.querySelector(".liveMatchesSection .upcoming-headline")?.textContent?.trim() || "Live Counter-Strike matches";
  const liveRows = Array.from(source.querySelectorAll(".liveMatchesSection .match-wrapper"));
  const liveSection = buildMatchListSection(liveHeadline, liveRows, "md3m-live-section", matchDate);
  if (liveSection) schedule.append(liveSection);
  const forYou = source.querySelector(".matches-list-column .starred-matches-list .matches-event-wrapper") || source.querySelector(".matches-list-column .matches-events-list .matches-event-wrapper.for-you");
  if (source.dataset.md3ParsedPins === "true") {
    const pinned = new Map();
    for (const row of source.querySelectorAll('.match-wrapper[data-pinned="true"]')) {
      if (!pinned.has(row.dataset.matchId)) pinned.set(row.dataset.matchId, row);
    }
    const rows = sortMatchesForSchedule([...pinned.values()], source);
    const section = buildMatchListSection("Pinned matches", rows, "md3m-recommended-section", matchDate);
    if (section) schedule.append(section);
  }
  if (forYou) {
    const recommended = Array.from(forYou.querySelectorAll(".match-wrapper")).filter(row =>
      !source.dataset.md3ParsedPins || (row.dataset.pinned !== "true" && !row.dataset.md3Unpinned));
    const rows = sortMatchesForSchedule(recommended, source);
    const eventName = sourceText(forYou, [".event-headline-wrapper .event-headline-text", ".event-headline-wrapper [data-event-headline]", ".match-event [data-event-headline]"]).replace(/\s*(?:LAN|ONLINE)$/i, "") || rows[0]?.querySelector(".match-event")?.getAttribute("data-event-headline") || "Recommended matches";
    const section = buildMatchListSection("Matches for you · " + eventName, rows, "md3m-recommended-section", matchDate);
    if (section) schedule.append(section);
  }
  const groups = new Map();
  for (const day of standardDays) {
    const title = sourceText(day, [":scope > .matches-list-headline"]) || "Upcoming matches";
    for (const row of day.querySelectorAll(".zone-entry-wrapper .match-wrapper")) {
      const local = localMatchTime(row);
      const date = local?.day || matchDateFromSection(day);
      const key = date || title;
      if (!groups.has(key)) groups.set(key, {title: local ? local.weekday + " - " + date : title, date, rows: []});
      groups.get(key).rows.push(row);
    }
  }
  for (const {title,date,rows} of [...groups.values()].sort((a,b) => a.date.localeCompare(b.date))) {
    const section = buildMatchListSection(title, sortMatchesForSchedule(rows, source), "md3m-day-section", date || matchDate);
    if (section) schedule.append(section);
  }
  eventPageDays.forEach((day) => {
    const title = sourceText(day, [".event-headline", ".matches-list-headline"]) || "Upcoming matches";
    const rows = sortMatchesForSchedule(Array.from(day.querySelectorAll(".zone-entry-wrapper .match-wrapper")), source);
    const dayDate = matchDateFromSection(day);
    const section = buildMatchListSection(title, rows, "md3m-day-section", dayDate || matchDate);
    if (section) schedule.append(section);
  });
  if (!schedule.childElementCount) schedule.append(buildEmptySchedule(filterCard, source));
  return schedule;
}
export {
  buildMatchesSchedule
};
