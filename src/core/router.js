import { normalizeRoutePath, hasDedicatedPageBuilder, PAGE_ROOT_SELECTOR, resolvePage } from "./routes.js";
import { location } from "./navigation.js";
import { PAGE_ROOT_IDS, restorePreservedTypeaheadWidgets } from "./page-state.js";
import { rebuildStreamsSection } from "../pages/streams.js";
import { installResponsivePageLayoutStyles } from "../layout/responsive.js";
import { commitStartupPageRender } from "./startup.js";
import { decorateFilterComponents } from '../components/app/filters.js';
import { rebuildHomeContent } from "../pages/home.js";
import { rebuildCalendarContent } from "../pages/calendar.js";
import { rebuildTimelinePage } from "../pages/timeline.js";
import { rebuildLivePage } from "../pages/live.js";
import { rebuildTransfersPage } from "../pages/transfers.js";
import { rebuildConfirmedPage } from "../pages/confirmed.js";
import { rebuildBettingAnalyticsPage } from "../pages/betting.js";
import { rebuildBrainPage } from "../pages/brain.js";
import { rebuildSignupPage } from "../pages/signup.js";
import { rebuildSkinsPage } from "../pages/skins.js";
import { rebuildVrsInvitesPage } from "../pages/vrs-invites.js";
import { rebuildValveRankingEvent } from "../pages/valve-ranking-event.js";
import { rebuildWorldRankingDetailsPage, rebuildValveRankingDetailsPage, rebuildRankingTeams } from "../pages/ranking.js";
import { rebuildTop20Page } from "../pages/top20.js";
import { rebuildPredictions } from "../pages/predictions.js";
import { rebuildProspectsPage } from "../pages/prospects.js";
import { rebuildHallOfFameProfilePage } from "../pages/hall-of-fame-profile.js";
import { rebuildHallOfFamePage } from "../pages/hall-of-fame.js";
import { rebuildPlayerAwardsPage } from "../pages/player-awards.js";
import { rebuildPlayerExplorerPage } from "../pages/player-explorer.js";
import { rebuildForumSubpage } from "../pages/forum-thread.js";
import { rebuildNewsArchivePage, rebuildArticleContent } from "../pages/news.js";
import { rebuildResultsContent } from "../pages/results.js";
import { rebuildMatchesPage } from "../pages/matches.js";
import { rebuildMatchDetail } from "../pages/match-detail.js";
import { rebuildEventsArchivePage, rebuildEventsPage } from "../pages/events.js";
import { rebuildEventDetail } from "../pages/event-detail.js";
import { rebuildProfilePage } from "../pages/profile.js";
import { rebuildPlayerArchive } from "../pages/player-archive.js";
import { rebuildForumHome } from "../pages/forums.js";
import { rebuildStatsOverview, rebuildStatsDataPage } from "../pages/stats.js";
import { rebuildStatsTeamPage } from "../pages/stats-team.js";
import { mountStatsIndex, rebuildStatsPlayerPage } from "../pages/stats-player.js";
import { rebuildStatsMatchPage } from "../pages/stats-match.js";
import { rebuildMajorPage } from "../pages/major.js";
import { rebuildFantasyPage } from "../pages/fantasy.js";
import { rebuildGalleryArchive, rebuildGalleryPhotoView, rebuildGalleryAlbum } from "../pages/gallery.js";
import { rebuildGenericContentPage } from "../pages/generic.js";
function hasCurrentPageRoot() {
  const route = normalizeRoutePath(location.pathname);
  const hasDedicatedBuilder = hasDedicatedPageBuilder(route);
  const pageRoots = PAGE_ROOT_IDS.map((id) => document.getElementById(id)).filter(Boolean);
  const currentRoot = pageRoots.find(
    (root) => root.id !== "hltv-md3-generic-root" && root.dataset.hltvMd3Route === route
  ) || (!hasDedicatedBuilder ? pageRoots.find((root) => root.id === "hltv-md3-generic-root" && root.dataset.hltvMd3Route === route) || null : null);
  const staleRoots = pageRoots.filter((root) => root !== currentRoot);
  const previousColumns = new Set(staleRoots.map((root) => root.closest(".colCon")).filter(Boolean));
  const previousGenericColumns = new Set(staleRoots.filter((root) => root.id === "hltv-md3-generic-root").map((root) => root.closest(".colCon")).filter(Boolean));
  const previousMajorBodies = new Set(staleRoots.filter((root) => root.id === "hltv-md3-major-root").map((root) => root.closest("body")).filter(Boolean));
  staleRoots.forEach((root) => {
    restorePreservedTypeaheadWidgets(root);
    root.remove();
  });
  previousColumns.forEach((columns) => {
    if (previousGenericColumns.has(columns)) columns.classList.remove("md3x-mounted");
    if (columns.querySelector(PAGE_ROOT_SELECTOR)) return;
    Array.from(columns.classList).filter((name) => /^md3.*-mounted$/.test(name)).forEach((name) => columns.classList.remove(name));
    Object.keys(columns.dataset).filter((name) => name.startsWith("hltvMd3") && name !== "hltvMd3Layout").forEach((name) => delete columns.dataset[name]);
  });
  previousMajorBodies.forEach((body) => body.classList.remove("md3-major-mounted"));
  return Boolean(currentRoot);
}
function rebuildCurrentPage() {
  const route = normalizeRoutePath(location.pathname);
  const page = resolvePage(route);
  if (!hasCurrentPageRoot()) {
    const builder = pageBuilders()[page.builder];
    if (!builder) throw new Error("Missing page builder: " + page.builder);
    if (page.options) builder(page.options);
    else builder();
  }
  const currentRoot = document.getElementById(page.rootId);
  decorateFilterComponents(currentRoot);
  if (currentRoot) currentRoot.dataset.hltvMd3Route = route;
  rebuildStreamsSection();
  installResponsivePageLayoutStyles();
  if (currentRoot?.dataset.hltvMd3Route === route) commitStartupPageRender();
}
function pageBuilders() {
  return {
    home: rebuildHomeContent,
    calendar: rebuildCalendarContent,
    timeline: rebuildTimelinePage,
    live: rebuildLivePage,
    transfers: rebuildTransfersPage,
    confirmed: rebuildConfirmedPage,
    betting: rebuildBettingAnalyticsPage,
    brain: rebuildBrainPage,
    signup: rebuildSignupPage,
    skins: rebuildSkinsPage,
    vrsInvites: rebuildVrsInvitesPage,
    worldRankingDetails: rebuildWorldRankingDetailsPage,
    valveRankingDetails: rebuildValveRankingDetailsPage,
    valveRankingEvent: rebuildValveRankingEvent,
    ranking: rebuildRankingTeams,
    top20: rebuildTop20Page,
    predictions: rebuildPredictions,
    prospects: rebuildProspectsPage,
    hallOfFameProfile: rebuildHallOfFameProfilePage,
    hallOfFame: rebuildHallOfFamePage,
    playerAwards: rebuildPlayerAwardsPage,
    playerExplorer: rebuildPlayerExplorerPage,
    forumThread: rebuildForumSubpage,
    newsArchive: rebuildNewsArchivePage,
    results: rebuildResultsContent,
    matches: rebuildMatchesPage,
    matchDetail: rebuildMatchDetail,
    eventsArchive: rebuildEventsArchivePage,
    events: rebuildEventsPage,
    eventDetail: rebuildEventDetail,
    profile: rebuildProfilePage,
    playerArchive: rebuildPlayerArchive,
    forums: rebuildForumHome,
    stats: rebuildStatsOverview,
    statsMatch: rebuildStatsMatchPage,
    statsTeam: rebuildStatsTeamPage,
    statsPlayer: rebuildStatsPlayerPage,
    statsData: rebuildStatsDataPage,
    major: rebuildMajorPage,
    fantasy: rebuildFantasyPage,
    galleries: rebuildGalleryArchive,
    galleryView: rebuildGalleryPhotoView,
    galleryAlbum: rebuildGalleryAlbum,
    article: rebuildArticleContent,
    statsLeaderboards: mountStatsIndex,
    generic: rebuildGenericContentPage
  };
}
export {
  hasCurrentPageRoot,
  pageBuilders,
  rebuildCurrentPage
};
