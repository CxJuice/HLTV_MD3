import { pageTimeout, pageClearTimeout, PageMutationObserver } from "../../../core/resources.js";
import { location, navigateSameDocument, navigationState } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { logoPalette } from "../../media/team-logo.js";
import { nodeText } from "../../foundation/text.js";
import { createSvgElement } from "../../foundation/svg.js";
import { matchRound } from "./match-round.js";

const finished = /match over|finished/i;
const interrupted = /postponed|cancel|delay|forfeit|abandoned/i;

function pendingTeam() {
  const card = createElement("div", "md3md-team md3md-team-pending");
  const shield = createSvgElement("svg", { viewBox: "0 0 48 48", "aria-hidden": "true", fill: "none" });
  shield.append(
    createSvgElement("path", { d: "M24 3 41 9v12q0 15-17 24Q7 36 7 21V9Z", fill: "currentColor", opacity: .12 }),
    createSvgElement("path", { d: "M24 3 41 9v12q0 15-17 24Q7 36 7 21V9Z", stroke: "currentColor", "stroke-width": 2 }),
    createSvgElement("path", { d: "M18.5 18a5.6 5.6 0 1 1 8.5 5c-2 1-3 2.3-3 4m0 5v.2", stroke: "currentColor", "stroke-width": 3, "stroke-linecap": "round" })
  );
  card.append(shield, createElement("strong", "md3md-pending-name", "Team TBD"));
  return card;
}

export function buildMatchHero(root, teamsBox) {
  const hero = createElement("header", "md3md-hero");
  const teams = [];
  const title = createElement("h1", "md3md-match-title");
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
  hero.append(summary, scoreline);

  const complete = finished.test(sourceText(teamsBox, [".countdown"]));
  const initialUrl = document.body.dataset.hltvMd3SpaSource === "true" ? location.href.split("#")[0] : null;
  let timer, previousStart, previousScore, previousCountdown, kickoff, mapWins;
  let reloadAtStart = false;
  let nativeTeams, teamCards, pending;
  function syncTeamColors() {
    const hidden = document.documentElement.hasAttribute("data-hltv-md3-hide-flags");
    teamCards.forEach((card, index) => {
      const key = index ? "--match-team-right" : "--match-team-left";
      hero.style.removeProperty(key);
      if (!hidden) return;
      const image = card.querySelector(".md3md-team-logo:not([data-md3-national-team])");
      const url = image?.src;
      if (!url || url.includes("/flags/")) return;
      void logoPalette(image, url).then(({ accent }) => {
        // The team or its light/dark artwork may change while the image decodes.
        if (accent && hero.contains(image) && image.src === url && document.documentElement.hasAttribute("data-hltv-md3-hide-flags")) {
          hero.style.setProperty(key, accent);
        }
      });
    });
  }
  function renderTeams() {
    // HLTV uses team2-gradient for BOTH empty slots. Preserve their document order.
    nativeTeams = Array.from(teamsBox.querySelectorAll(".team1-gradient, .team2-gradient")).slice(0, 2);
    if (nativeTeams.length === 1 && nativeTeams[0].matches(".team2-gradient")) nativeTeams.unshift(null);
    teams.length = 0;
    teamCards = [0, 1].map(index => {
      const side = nativeTeams[index];
      const link = side?.querySelector('a[href*="/team/"]');
      const logo = sourceImage(side, ".logo", 96);
      const name = sourceText(side, [".teamName"]) || nodeText(link) || logo?.alt;
      if (!name || /^(TBA|TBD|\?)$/i.test(name)) return pendingTeam();
      teams.push({ name, logo });
      const card = link ? dataAnchor(link.getAttribute("href"), "md3md-team") : createElement("div", "md3md-team");
      if (logo) appendDataImage(card, logo, "md3md-team-logo", "");
      card.append(createElement("strong", "md3md-team-name", name));
      const country = sourceImage(side.parentElement, ":scope > img", 24);
      if (country) {
        const region = createElement("span", "md3md-team-region", country.alt);
        appendDataImage(region, country, "md3md-flag", "");
        card.append(region);
      }
      return card;
    });
    pending = teams.length < 2;
    hero.classList.toggle("md3md-awaiting-teams", pending);
    if (pending) {
      const round = sourceText(teamsBox, [".timeAndEvent .text:not(.dummy-spacer)"]);
      title.textContent = matchRound(round, nodeText(eventLink)) || "Teams to be announced";
      summary.append(format);
      score.replaceChildren(title, total, badge);
    } else {
      title.textContent = teams.map(team => team.name).join(" vs. ");
      date.before(title);
      score.replaceChildren(badge, total, format);
    }
    scoreline.replaceChildren(teamCards[0], score, teamCards[1]);
    syncTeamColors();
    previousStart = previousScore = undefined;
  }
  function refresh() {
    if (timer != null) pageClearTimeout(timer);
    timer = null;
    const countdown = teamsBox.querySelector(".countdown");
    const status = nodeText(countdown);
    const value = countdown?.dataset.unix || teamsBox.querySelector(".time[data-unix]")?.dataset.unix;
    const start = /^\d{10}(?:\d{3})?$/.test(value) ? Number(value) * (value.length === 10 ? 1000 : 1) : 0;
    const seconds = Math.ceil((start - Date.now()) / 1000);
    const phase = finished.test(status) ? "finished" : interrupted.test(status) ? "paused" : /\blive\b/i.test(status) ? "live" : "upcoming";
    const phaseChanged = root.dataset.matchPhase !== phase;
    if (phaseChanged) root.dataset.matchPhase = phase;
    if (start !== previousStart || phaseChanged) {
      previousStart = start;
      previousCountdown = undefined;
      const local = start && new Date(start);
      kickoff = local ? local.toTimeString().slice(0, 5) : sourceText(teamsBox, [".timeAndEvent .time", ".time"]);
      const day = local ? local.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric" }) : sourceText(teamsBox, [".timeAndEvent .date", ".date"]);
      date.textContent = pending && day && phase === "upcoming" ? day : [day, kickoff].filter(Boolean).join(" · ");
      if (local) date.dateTime = local.toISOString();
      else date.removeAttribute("datetime");
      reloadAtStart = Boolean(initialUrl && seconds > 0 && phase === "upcoming" && countdown?.hasAttribute("data-time-countdown"));
    }
    if (phase !== "upcoming") reloadAtStart = false;
    if (phase === "upcoming" && countdown?.hasAttribute("data-time-countdown") && seconds > 0) {
      if (pending && seconds >= 86400) {
        const minutes = Math.floor(seconds / 60);
        const label = `Starts in ${Math.floor(minutes / 1440)}d ${Math.floor(minutes / 60) % 24}h ${minutes % 60}m`;
        if (previousCountdown !== label) {
          previousCountdown = label;
          badge.textContent = label;
        }
        timer = pageTimeout(refresh, (seconds % 60 + 1) * 1000);
      } else {
        badge.textContent = Math.floor(seconds / 3600) + "h : " + Math.floor(seconds / 60) % 60 + "m : " + seconds % 60 + "s";
        timer = pageTimeout(refresh, 1000);
      }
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

    const native = [0, 1].map(index => sourceText(nativeTeams[index], [".won", ".lost", ".draw"]));
    const scores = native.every(value => /^\d+$/.test(value)) ? native : phase === "live" ? mapWins : null;
    const winner = phase === "finished" ? nativeTeams.findIndex(team => team?.querySelector(".won")) : -1;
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
  renderTeams();
  const colorObserver = new PageMutationObserver(syncTeamColors);
  colorObserver.observe(document.documentElement, { attributeFilter: ["data-hltv-md3-hide-flags"] });
  colorObserver.observe(scoreline, { subtree: true, attributeFilter: ["src"] });
  refresh();
  new PageMutationObserver(records => {
    if (records.some(record => {
      const target = record.target.nodeType === 1 ? record.target : record.target.parentElement;
      return target === teamsBox || target?.closest(".teamName, .noteam") ||
        record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(node =>
          node.matches?.(".team1-gradient, .team2-gradient, .teamName"));
    })) renderTeams();
    refresh();
  }).observe(teamsBox, {
    subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "data-unix", "data-time-countdown"]
  });
  return { hero, complete, setMaps, teams };
}
