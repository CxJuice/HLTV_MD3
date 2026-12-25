import { PageMutationObserver } from "../core/resources.js";
import { buildMatchMaps } from '../components/hltv/match-detail/match-maps.js';
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { installMatchDetailStyles, installMatchTimelineStyles } from "../components/hltv/match-detail/styles.js";
import { installResultComponentStyles } from "../components/styles/result.js";
import { installResultDataDesignStyles } from "../components/hltv/stats-match/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { dataAnchor } from "../components/navigation/link.js";
import { buildMatchHero } from "../components/hltv/match-detail/match-hero.js";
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
  const { hero, complete, setMaps, teams } = buildMatchHero(root, teamsBox);
  const overview = createElement("div", "md3md-overview");
  overview.append(hero);
  const eventContext = buildMatchEventContext(columns);
  if (eventContext) {
    overview.classList.add("has-event");
    overview.append(eventContext);
  }
  let stats = buildMatchStats(source, root);
  const liveScoreboard = buildMatchScoreboard(source, stats?.updateLive);
  if (liveScoreboard) main.append(liveScoreboard.section);
  else if (!complete) {
    const lateBoard = new PageMutationObserver(() => {
      if (!source.querySelector("#scoreboardElement")) return;
      lateBoard.disconnect();
      if (!stats) {
        stats = buildMatchStats(source, root);
        if (stats) main.prepend(attachExpansion(stats.section, true));
      }
      const board = buildMatchScoreboard(source, stats?.updateLive);
      if (!board) return;
      main.prepend(attachExpansion(board.section, true));
      if (timeline) content.dispatchEvent(new Event("md3-scoreboard-added"));
      else shell.prepend(buildMatchSectionTimeline(content));
    });
    lateBoard.observe(source, {childList:true,subtree:true});
  }
  const maps = buildMatchMaps(source.querySelector(".maps"), setMaps, teams);
  if (maps) main.append(maps);
  const media = buildMatchMedia(source);
  if (media && !complete) main.append(media);
  if (stats) main.append(stats.section);
  const mvp = buildMatchMvp(source);
  if (mvp) main.append(mvp);
  if (media && complete) main.append(media);
  const badges = installMatchBadges(root);
  const comparisons = [
    buildMatchLineups(source), buildMapComparison(source), buildMatchVrs(source),
    buildMatchHistory(source, badges), buildMatchMeetings(source, badges)
  ];
  main.append(...comparisons.filter(Boolean));
  const analytics = source.querySelector('.matchpage-analytics-center-container[href^="/betting/analytics/"]');
  if (analytics) {
    const section = createCard({ tag: "section", className: "md3md-card" });
    section.id = "hltv-md3-match-betting";
    section.append(createElement("h2", "md3md-card-title", "Betting"),
      dataAnchor(analytics.getAttribute("href"), "md3md-analytics-link", sourceText(analytics, [".smartphone-only"]) || "Analytics center"));
    main.append(section);
  }
  layout.append(main);
  root.append(overview, layout);
  const related = buildMatchRelated(columns, badges);
  if (related) root.append(related);
  const comments = buildMatchComments(columns);
  if (comments) root.append(comments);
  root.querySelectorAll(".md3md-main > section, .md3md-overview > section, :scope > section").forEach((section) => {
    const title2 = nodeText(section.querySelector("h2"));
    const open = section === eventContext ? !matchMedia("(max-width: 1200px)").matches :
      !["Rewatch", "Matches, past 3 months", "Head to head", "VRS result", "Other matches"].includes(title2);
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
