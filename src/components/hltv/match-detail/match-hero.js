import { pageTimeout, pageClearTimeout, PageMutationObserver } from "../../../core/resources.js";
import { location, navigateSameDocument, navigationState } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { nodeText } from "../../foundation/text.js";

const finished = /match over|finished/i;
const interrupted = /postponed|cancel|delay|forfeit|abandoned/i;

export function buildMatchHero(root, teamsBox) {
  const hero = createElement("header", "md3md-hero");
  const selectors = [".team1-gradient", ".team2-gradient"];
  const nativeTeams = selectors.map(selector => teamsBox.querySelector(selector));
  const teamCards = nativeTeams.map((sourceTeam) => {
    if (!sourceTeam) return null;
    const sourceLink = sourceTeam.querySelector('a[href*="/team/"]');
    const card = sourceLink ? dataAnchor(sourceLink.getAttribute("href"), "md3md-team") : createElement("div", "md3md-team");
    const logo = sourceImage(sourceTeam, ".logo", 96);
    if (logo) appendDataImage(card, logo, "md3md-team-logo", "");
    card.append(createElement("strong", "md3md-team-name", sourceText(sourceTeam, [".teamName"]) || nodeText(sourceLink) || "Team"));
    const country = sourceImage(sourceTeam.parentElement, ":scope > img", 24);
    if (country) {
      const region = createElement("span", "md3md-team-region", country.alt);
      appendDataImage(region, country, "md3md-flag", "");
      card.append(region);
    }
    return card;
  });
  const title = createElement("h1", "md3md-match-title", nativeTeams.map((team) => sourceText(team, [".teamName"])).filter(Boolean).join(" vs. "));
  const summary = createElement("div", "md3md-summary");
  const eventLink = teamsBox.querySelector('.timeAndEvent a[href*="/events/"]');
  if (eventLink) summary.append(dataAnchor(eventLink.getAttribute("href"), "md3md-event-link", nodeText(eventLink)));
  const date = createElement("time", "md3md-date");
  summary.append(title, date);
  const scoreline = createElement("div", "md3md-scoreline");
  const score = createElement("div", "md3md-series-result");
  const badge = createElement("span", "md3md-status");
  const total = createElement("div", "md3md-series-score");
  total.setAttribute("aria-live", "polite");
  const format = createElement("span", "md3md-series-format");
  score.append(badge, total, format);
  if (teamCards[0]) scoreline.append(teamCards[0]);
  scoreline.append(score);
  if (teamCards[1]) scoreline.append(teamCards[1]);
  hero.append(summary, scoreline);

  const complete = finished.test(sourceText(teamsBox, [".countdown"]));
  const initialUrl = document.body.dataset.hltvMd3SpaSource === "true" ? location.href.split("#")[0] : null;
  let timer, previousStart, previousScore, kickoff, mapWins;
  let reloadAtStart = false;
  function refresh() {
    if (timer != null) pageClearTimeout(timer);
    timer = null;
    const countdown = teamsBox.querySelector(".countdown");
    const status = nodeText(countdown);
    const value = countdown?.dataset.unix || teamsBox.querySelector(".time[data-unix]")?.dataset.unix;
    const start = /^\d{10}(?:\d{3})?$/.test(value) ? Number(value) * (value.length === 10 ? 1000 : 1) : 0;
    const seconds = Math.ceil((start - Date.now()) / 1000);
    const phase = finished.test(status) ? "finished" : interrupted.test(status) ? "paused" : /\blive\b/i.test(status) ? "live" : "upcoming";
    if (root.dataset.matchPhase !== phase) root.dataset.matchPhase = phase;
    if (start !== previousStart) {
      previousStart = start;
      const local = start && new Date(start);
      kickoff = local ? local.toTimeString().slice(0, 5) : sourceText(teamsBox, [".timeAndEvent .time", ".time"]);
      const day = local ? local.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" }) : sourceText(teamsBox, [".timeAndEvent .date", ".date"]);
      date.textContent = [day, kickoff].filter(Boolean).join(" · ");
      if (local) date.dateTime = local.toISOString();
      else date.removeAttribute("datetime");
      reloadAtStart = Boolean(initialUrl && seconds > 0 && phase === "upcoming" && countdown?.hasAttribute("data-time-countdown"));
    }
    if (phase !== "upcoming") reloadAtStart = false;
    if (phase === "upcoming" && countdown?.hasAttribute("data-time-countdown") && seconds > 0) {
      badge.textContent = Math.floor(seconds / 3600) + "h : " + Math.floor(seconds / 60) % 60 + "m : " + seconds % 60 + "s";
      timer = pageTimeout(refresh, 1000);
    } else {
      badge.textContent = phase === "finished" ? "Final result" :
        phase === "upcoming" && (!status || /\d+h\s*:/.test(status)) ? "Awaiting start" : status;
      // Parsed SPA documents lack HLTV's live bootstrap. Refresh once at kickoff.
      if (reloadAtStart && seconds <= 0) {
        if (navigationState.spaNavigation) timer = pageTimeout(refresh, 1000);
        else if (root.isConnected && location.href.split("#")[0] === initialUrl) {
          reloadAtStart = false;
          void navigateSameDocument(location.href, { history: "replace", scroll: [window.scrollX, window.scrollY] });
        }
      }
    }

    const teams = selectors.map(selector => teamsBox.querySelector(selector));
    const native = teams.map(team => sourceText(team, [".won", ".lost", ".draw"]));
    const scores = native.every(value => /^\d+$/.test(value)) ? native : phase === "live" ? mapWins : null;
    const winner = phase === "finished" ? teams.findIndex(team => team?.querySelector(".won")) : -1;
    const display = phase === "upcoming" && kickoff ? kickoff : "VS";
    const key = [phase, winner, ...(scores || [display])].join("|");
    if (key === previousScore) return;
    previousScore = key;
    total.replaceChildren();
    if (!scores) total.textContent = display;
    teamCards.forEach((card, index) => {
      card?.querySelector(".md3md-winner-badge")?.remove();
      if (winner === index) card?.append(createElement("span", "md3md-winner-badge", "Winner"));
      if (!scores) return;
      if (index) total.append(createElement("span", "md3md-score-separator", ":"));
      total.append(createElement("strong", winner === index ? "md3md-positive" : "", scores[index]));
    });
  }
  function setMaps(data) {
    const bestOf = data.format.match(/best of (\d+)/i);
    format.textContent = bestOf ? "BO" + bestOf[1] : "";
    // Only count completed, actual maps. A simulated pick or a round lead is not a series win.
    const wins = [".results-left.won", ".results-right.won"].map(selector =>
      data.maps.filter(map => map.querySelector(selector)).length);
    mapWins = wins.some(Boolean) ? wins : null;
    if (root.dataset.matchPhase === "live") refresh();
  }
  refresh();
  new PageMutationObserver(refresh).observe(teamsBox, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "data-unix", "data-time-countdown"]
  });
  return { hero, complete, setMaps };
}
