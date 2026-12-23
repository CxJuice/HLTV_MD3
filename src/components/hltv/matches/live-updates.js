import { PageMutationObserver, pageFrame } from "../../../core/resources.js";
import { matchDataCache, pageState } from "../../../core/page-state.js";
import { buildMatchesSchedule } from "./schedule.js";
import { buildMatchCard } from "./match-card.js";
import { matchCountLabel } from "./match-list-section.js";
import { collectMatchData } from "./model.js";

// Keep the existing controls, images and focus when only the score changes.
// Fall back to the card builder when a score appears or disappears.
function refreshScores(cards, match) {
  const { teams } = collectMatchData(match);
  for (const card of cards) {
    const rows = card.querySelectorAll(".md3m-team-row");
    if (rows.length !== teams.length) return false;
    for (const [index, team] of teams.entries()) {
      const score = rows[index].querySelector(".md3m-team-score");
      if (Boolean(score) !== Boolean(team.score)) return false;
      if (score && score.textContent !== team.score) score.textContent = team.score;
    }
  }
  return true;
}

function installMatchesLiveUpdates(source, layout) {
  if (!source || source.dataset.hltvMd3LiveObserver === "true") return;
  source.dataset.hltvMd3LiveObserver = "true";
  let pending = false;
  let fullScheduleRefreshPending = false;
  const changedMatches = new Map();
  const observer = new PageMutationObserver((records) => {
    if (!layout.isConnected) return observer.disconnect();
    let structureChanged = false;
    let selectedFilterState = null;
    const filterState = () => {
      if (selectedFilterState) return selectedFilterState;
      const controls = Array.from(document.querySelectorAll("#hltv-md3-matches-root .md3m-filter-card .md3m-checkbox")).filter((control) => control.checked);
      return selectedFilterState = {
        ids: new Set(controls.map((input) => input.dataset.sourceFilterId || input.id.replace(/^md3m-filter-/, ""))),
        hasEvent: controls.some((input) => input.classList.contains("md3m-filter-event"))
      };
    };
    let activeFilterChanged = false;
    records.forEach((record) => {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      const match = target?.closest(".match-wrapper");
      if (match) {
        // HLTV restores saved filters after mount by hiding/unhiding the original rows.
        if (target === match && (record.attributeName === "hidden" ||
            (record.attributeName === "class" && /(?:^|\s)hidden(?:\s|$)/.test(record.oldValue || "") !== match.classList.contains("hidden")))) structureChanged = true;
        if (record.attributeName === "data-pinned" || target.closest("[data-match-pin-btn]") ||
            (record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(node =>
              node instanceof Element && (node.matches("[data-match-pin-btn]") || node.querySelector("[data-match-pin-btn]"))))) structureChanged = true;
        if (record.type === "attributes" && record.attributeName === "class" && target !== match && !target.matches(".match-event,.match-info,.match-meta,.match-time,.match-stage,.match-rating,.fa-star,.match-team,.match-teamname,.match-team-logo,.match-event-logo,img,.match-btn-wrapper,.match-btn,.fa-thumb-tack-filled,[data-match-pin-btn],.expand-match-btn,.match-analytics-btn")) return;
        matchDataCache.delete(match);
        const scoreOnly = record.type !== "attributes" && Boolean(target.closest(".match-team-livescore .match-team-score"));
        changedMatches.set(match, scoreOnly && changedMatches.get(match) !== false);
        if (record.type === "attributes" && ["data-pinned", "data-eventtype", "data-region", "data-event-id"].includes(record.attributeName)) {
          const state = filterState();
          const ids = state.ids;
          activeFilterChanged ||= record.attributeName === "data-pinned" && ids.has("star-selected") || record.attributeName === "data-eventtype" && (ids.has("ranked") || ids.has("unranked")) || record.attributeName === "data-region" && ["Europe", "Asia", "Americas"].some((region) => ids.has(region)) || record.attributeName === "data-event-id" && state.hasEvent;
        }
        if (record.type === "attributes" && record.attributeName === "data-stars" && filterState().ids.has("star-selected")) {
          activeFilterChanged = true;
        }
      } else if (record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some((node) => node instanceof Element && (node.matches(".match-wrapper,.matches-list-section") || node.querySelector(".match-wrapper")))) structureChanged = true;
    });
    fullScheduleRefreshPending ||= structureChanged || activeFilterChanged;
    if (pending || (!fullScheduleRefreshPending && !changedMatches.size)) return;
    pending = true;
    pageFrame(() => {
      pending = false;
      if (!layout.isConnected) return;
      if (fullScheduleRefreshPending) {
        fullScheduleRefreshPending = false;
        const current = layout.querySelector(".md3m-schedule");
        if (current) current.replaceWith(buildMatchesSchedule(source));
        changedMatches.clear();
        return;
      }
      changedMatches.forEach((scoreOnly, match) => {
        const visibleCards = (pageState.matchCardsBySource.get(match) || []).filter((card) => card.isConnected);
        if (!visibleCards.length) return;
        if (scoreOnly && refreshScores(visibleCards, match)) return;
        const replacements = [];
        visibleCards.forEach((card) => {
          const fresh = buildMatchCard(match);
          if (!fresh) {
            const list = card.parentElement;
            card.remove();
            if (list.childElementCount) {
              list.parentElement.querySelector(".md3m-match-count").textContent = matchCountLabel(list.childElementCount);
            } else list.parentElement.remove();
            return;
          }
          card.replaceWith(fresh);
          replacements.push(fresh);
        });
        pageState.matchCardsBySource.set(match, replacements);
      });
      changedMatches.clear();
    });
  });
  observer.observe(source, { subtree: true, childList: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ["hidden", "class", "data-pinned", "data-stars", "data-eventtype", "data-event-id", "data-region", "live"] });
}
export {
  installMatchesLiveUpdates
};
