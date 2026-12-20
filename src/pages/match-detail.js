import { pageTimeout, PageMutationObserver } from "../core/resources.js";
import { buildMatchMaps } from '../components/hltv/match-detail/match-maps.js';
import { normalizeRoutePath } from "../core/routes.js";
import { location, navigateSameDocument, navigationState } from "../core/navigation.js";
import { installMatchDetailStyles, installMatchTimelineStyles } from "../components/hltv/match-detail/styles.js";
import { installResultComponentStyles } from "../components/styles/result.js";
import { installResultDataDesignStyles } from "../components/hltv/stats-match/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { dataAnchor } from "../components/navigation/link.js";
import { appendDataImage } from "../components/media/image.js";
import { nodeText } from "../components/foundation/text.js";
import { buildMatchEventContext } from "../components/hltv/match-detail/match-event-context.js";
import { buildMatchScoreboard } from "../components/hltv/match-detail/match-scoreboard.js";
import { attachExpansion } from "../components/containment/expansion.js";
import { createCard } from "../components/containment/card.js";
import { buildMatchMedia } from "../components/hltv/match-detail/match-media.js";
import { buildMatchStats } from "../components/hltv/match-detail/match-stats.js";
import { buildMapComparison } from "../components/hltv/match-detail/map-comparison.js";
import { buildMatchLineups } from "../components/hltv/match-detail/match-lineups.js";
import { buildMatchMvp } from "../components/hltv/match-detail/match-mvp.js";
import { installMatchBadges } from "../components/hltv/home/match-badges.js";
import { buildMatchHistory } from "../components/hltv/match-detail/match-history.js";
import { buildMatchMeetings } from "../components/hltv/match-detail/match-meetings.js";
import { buildMatchVrs } from "../components/hltv/match-detail/match-vrs.js";
import { buildMatchRelated } from "../components/hltv/match-detail/match-related.js";
import { buildMatchComments } from "../components/hltv/match-detail/match-comments.js";
import { buildMatchSectionTimeline } from "../components/hltv/match-detail/match-section-timeline.js";
function rebuildMatchDetail() {
  if (!/^\/matches\/\d+(?:\/|$)/.test(normalizeRoutePath(location.pathname))) return;
  const source = document.querySelector(".contentCol .match-page");
  const columns = source?.closest(".colCon");
  const teamsBox = source?.querySelector(".teamsBox:not(.smartphone-only)") || source?.querySelector(".teamsBox");
  if (!source || !columns || !teamsBox || columns.querySelector("#hltv-md3-match-detail-root")) return;
  installMatchDetailStyles();
  installResultComponentStyles();
  installResultDataDesignStyles();
  installMatchTimelineStyles();
  const root = createElement("main", "md3md-root");
  root.id = "hltv-md3-match-detail-root";
  const layout = createElement("div", "md3md-layout");
  const main = createElement("div", "md3md-main");
  const hero = createElement("header", "md3md-hero");
  const nativeTeams = [".team1-gradient", ".team2-gradient"].map((selector) => teamsBox.querySelector(selector));
  const complete = /match over|finished/i.test(sourceText(teamsBox, [".countdown"]));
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
    if (complete && sourceTeam.querySelector(".won")) card.append(createElement("span", "md3md-winner-badge", "Winner"));
    return card;
  });
  const title = createElement("h1", "md3md-match-title", nativeTeams.map((team) => sourceText(team, [".teamName"])).filter(Boolean).join(" vs. "));
  const summary = createElement("div", "md3md-summary");
  const eventLink = teamsBox.querySelector('.timeAndEvent a[href*="/events/"]');
  if (eventLink) summary.append(dataAnchor(eventLink.getAttribute("href"), "md3md-event-link", nodeText(eventLink)));
  summary.append(title, createElement("p", "md3md-date", [sourceText(teamsBox, [".timeAndEvent .date", ".date"]), sourceText(teamsBox, [".timeAndEvent .time", ".time"])].filter(Boolean).join(" · ")));
  const scoreline = createElement("div", "md3md-scoreline");
  const score = createElement("div", "md3md-series-result");
  const status = sourceText(teamsBox, [".countdown"]);
  const countdown = teamsBox.querySelector(".countdown");
  const start = Number(countdown?.dataset.unix || teamsBox.querySelector(".time[data-unix]")?.dataset.unix);
  if (status || start) {
    const badge = createElement("span", "md3md-status", complete ? "Final result" : status);
    score.append(badge);
    if (!complete && countdown) {
      // Parsed match pages have no HLTV clock or live-session bootstrap.
      // Recheck once at kickoff, in this history entry, only while still on it.
      const upcomingUrl = document.body.dataset.hltvMd3SpaSource === "true" &&
        countdown.hasAttribute("data-time-countdown") && start ? location.href : "";
      const tick = () => {
        const current = nodeText(countdown);
        const seconds = Math.ceil((start - Date.now()) / 1000);
        if (seconds > 0 && countdown.hasAttribute("data-time-countdown") && !/live|postponed|cancel|delay|over/i.test(current)) {
          badge.textContent = Math.floor(seconds/3600) + "h : " + Math.floor(seconds/60)%60 + "m : " + seconds%60 + "s";
          pageTimeout(tick, 1000);
        } else {
          badge.textContent = seconds <= 0 && /\d+h\s*:/.test(current) ? "Awaiting start" : current;
          if (upcomingUrl && seconds <= 0 && !/live|postponed|cancel|delay|over/i.test(current)) {
            if (navigationState.spaNavigation) {
              pageTimeout(tick, 1000);
            } else if (root.isConnected && location.href.split("#")[0] === upcomingUrl.split("#")[0]) {
              void navigateSameDocument(location.href, { history: "replace", scroll: [window.scrollX, window.scrollY] });
            }
          }
        }
      };
      tick();
      new PageMutationObserver(() => {
        if (!start || Date.now() >= start || /live|postponed|cancel|delay|over/i.test(nodeText(countdown))) badge.textContent = nodeText(countdown);
      }).observe(countdown, {subtree:true,childList:true,characterData:true});
    }
  }
  const total = createElement("div", "md3md-series-score");
  nativeTeams.forEach((team, index) => {
    if (index) total.append(createElement("span", "md3md-score-separator", ":"));
    total.append(createElement("strong", complete && team?.querySelector(".won") ? "md3md-positive" : "", sourceText(team, [".won", ".lost", ".draw"]) || "—"));
  });
  score.append(total);
  if (teamCards[0]) scoreline.append(teamCards[0]);
  scoreline.append(score);
  if (teamCards[1]) scoreline.append(teamCards[1]);
  hero.append(summary, scoreline);
  const overview = createElement("div", "md3md-overview");
  overview.append(hero);
  const eventContext = buildMatchEventContext(columns);
  if (eventContext) {
    overview.classList.add("has-event");
    overview.append(eventContext);
  }
  const liveScoreboard = buildMatchScoreboard(source);
  if (liveScoreboard) main.append(liveScoreboard.section);
  else if (!complete) {
    const lateBoard = new PageMutationObserver(() => {
      if (!source.querySelector("#scoreboardElement")) return;
      lateBoard.disconnect();
      const board = buildMatchScoreboard(source);
      if (!board) return;
      main.prepend(attachExpansion(board.section, true));
      if (timeline) content.dispatchEvent(new Event("md3-scoreboard-added"));
      else shell.prepend(buildMatchSectionTimeline(content));
    });
    lateBoard.observe(source, {childList:true,subtree:true});
  }
  const maps = buildMatchMaps(source.querySelector(".maps"));
  if (maps) main.append(maps);
  const media = buildMatchMedia(source);
  if (media) main.append(media);
  const stats = buildMatchStats(source);
  if (stats) main.append(stats.section);
  const analytics = source.querySelector('.matchpage-analytics-center-container[href^="/betting/analytics/"]');
  if (analytics) {
    const section = createCard({ tag: "section", className: "md3md-card" });
    section.id = "hltv-md3-match-betting";
    section.append(createElement("h2", "md3md-card-title", "Betting"),
      dataAnchor(analytics.getAttribute("href"), "md3md-analytics-link", sourceText(analytics, [".smartphone-only"]) || "Analytics center"));
    main.append(section);
  }
  const badges = installMatchBadges(root);
  [buildMatchLineups(source), buildMapComparison(source), buildMatchMvp(source), buildMatchHistory(source, badges), buildMatchMeetings(source, badges), buildMatchVrs(source)].filter(Boolean).forEach((section) => main.append(section));
  layout.append(main);
  root.append(overview, layout);
  const related = buildMatchRelated(columns, badges);
  if (related) root.append(related);
  const comments = buildMatchComments(columns);
  if (comments) root.append(comments);
  root.querySelectorAll(".md3md-main > section, .md3md-overview > section, :scope > section").forEach((section) => {
    const title2 = nodeText(section.querySelector("h2"));
    const open = !["Rewatch", "Matches, past 3 months", "Head to head", "VRS result", "Other matches"].includes(title2);
    attachExpansion(section, open);
  });
  const content = createElement("div", "md3md-content");
  content.append(...Array.from(root.children));
  const shell = createElement("div", "md3md-shell");
  const timeline = buildMatchSectionTimeline(content);
  if (timeline) shell.append(timeline);
  shell.append(content);
  root.append(shell);
  columns.classList.add("md3md-mounted");
  columns.append(root);
}
export {
  rebuildMatchDetail
};
