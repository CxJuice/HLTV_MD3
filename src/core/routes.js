import { normalizeRoutePath, usesNativeDocument } from "./native-routes.js";
const exact = (value) => (route) => route === value;
const family = (value) => (route) => route === value || route.startsWith(value + "/");
const pattern = (value) => (route) => value.test(route);
const isEventMatchesRoute = (path) => /^\/events\/\d+\/matches$/.test(normalizeRoutePath(path));
const isValveRankingTeamsRoute = (path) => /^\/valve-ranking\/teams(?:\/\d{4}\/[a-z]+\/\d{1,2}(?:\/(?:region|country)\/[^/]+)?)?$/.test(normalizeRoutePath(path));
const isValveRankingDetailsRoute = (path) => /^\/valve-ranking\/teams\/details\/\d{4}\/[a-z]+\/\d{1,2}$/.test(normalizeRoutePath(path));
const isWorldRankingDetailsRoute = (path) => /^\/ranking\/teams\/\d{4}\/[a-z]+\/\d{1,2}\/details\/\d+$/.test(normalizeRoutePath(path));
function isEventOverviewRoute(path) {
  const route = normalizeRoutePath(path);
  return /^\/events\/\d+(?:\/[^/]+)?$/.test(route) && !/^\/events\/\d+\/(?:matches|results|stats|overview)$/.test(route);
}
function isForumSubpageRoute(path) {
  const route = normalizeRoutePath(path);
  return route.startsWith("/forums/threads/") || !["/forums/search", "/forums/rules"].includes(route) && /^\/forums\/[^/]+(?:\/\d+)?$/.test(route);
}
const isPlayerAwardsRoute = (path) => ["/players/mvp", "/players/evp"].includes(normalizeRoutePath(path));
const isPlayerExplorerRoute = (path) => normalizeRoutePath(path) === "/players/explore";
const isSkinsRoute = (path) => family("/skins")(normalizeRoutePath(path));
const isTop20Route = (path) => /^\/players\/top20(?:\/\d{4})?$/.test(normalizeRoutePath(path));
const isPredictionRoute = (path) => /^\/top20\/predictions(?:\/\d{4}(?:\/\d+)?)?$/.test(normalizeRoutePath(path));
const isProspectsRoute = (path) => /^\/players\/prospects(?:\/\d{4}\/[a-z]+)?$/.test(normalizeRoutePath(path));
const isHallOfFameRoute = (path) => normalizeRoutePath(path) === "/hall-of-fame";
const isHallOfFameDetailRoute = (path) => /^\/hof\/\d+(?:\/|$)/.test(normalizeRoutePath(path));
const isEntityProfileRoute = (path) => /^\/(?:team|player|coach)\/\d+(?:\/|$)/.test(normalizeRoutePath(path));
const isStatsTeamRoute = (path) => {
  const route = normalizeRoutePath(path);
  return /^\/stats\/teams\/(?:(?:matches|maps|players|events|lineups)\/|map\/\d+\/)?\d+(?:\/[^/]+)?$/.test(route) ||
    /^\/stats\/lineup(?:\/(?:matches|maps|players(?:\/(?:flashes|openingkills))?|events|map\/\d+))?$/.test(route);
};
const isStatsMatchRoute = (path) => /^\/stats\/matches\/(?:(?:performance|economy|heatmap)\/)?(?:mapstatsid\/)?\d+(?:\/|$)/.test(normalizeRoutePath(path));
const isStatsDataRoute = (path) => [
  "/stats/players",
  "/stats/teams",
  "/stats/matches",
  "/stats/events",
  "/stats/maps",
  "/stats/aces",
  "/stats/players/entrying",
  "/stats/players/trading",
  "/stats/players/opening",
  "/stats/players/closing",
  "/stats/players/sniping",
  "/stats/players/grenades",
  "/stats/players/flashbangs",
  "/stats/players/openingkills",
  "/stats/players/pistols",
  "/stats/teams/ftu",
  "/stats/teams/pistols"
].includes(normalizeRoutePath(path)) || /^\/stats\/(?:maps\/map\/\d+(?:\/[^/]+)?|events\/clutches\/\d+(?:\/[^/]+){0,2})$/.test(normalizeRoutePath(path));

// A tab can have its own renderer and still belong to the statistics index.
function statsTabPath(path) {
  const route = normalizeRoutePath(path);
  if (route === "/stats") return route;
  if (family("/stats/players/compare")(route)) return "/stats/players/compare";
  if (family("/stats/leaderboards")(route)) return "/stats/leaderboards";
  if (!isStatsDataRoute(route)) return "";
  if (route.startsWith("/stats/events/clutches/")) return "/stats/events/clutches";
  return route.split("/").slice(0, 3).join("/");
}
const page = (id, root, matches, builder, options) => Object.freeze({
  id,
  rootId: `hltv-md3-${root}-root`,
  matches,
  builder,
  options
});
const PAGE_ROUTES = Object.freeze([
  page("home", "home", exact("/"), "home"),
  page("calendar", "calendar", exact("/calendar"), "calendar"),
  page("timeline", "timeline", exact("/game/timeline"), "timeline"),
  page("live", "live", exact("/live"), "live"),
  page("transfers", "transfers", exact("/transfers"), "transfers"),
  page("confirmed", "confirmed", (route) => route === "/confirmed" || /^\/confirmed\/\d+(?:\/|$)/.test(route), "confirmed"),
  page("betting", "betting", pattern(/^\/betting\/analytics(?:\/(?!\d+(?:\/|$)).*)?$/), "betting"),
  page("brain", "ai", exact("/ai"), "brain"),
  page("signup", "signup", exact("/signup"), "signup"),
  page("skins", "skins", isSkinsRoute, "skins"),
  page("vrs-invites", "vrs-invites", exact("/valve-ranking/invites"), "vrsInvites"),
  page("world-ranking-details", "world-ranking-details", isWorldRankingDetailsRoute, "worldRankingDetails"),
  page("valve-ranking-event", "ranking", pattern(/^\/valve-ranking\/teams\/event\/\d+$/), "valveRankingEvent"),
  page("valve-ranking-details", "valve-ranking-details", isValveRankingDetailsRoute, "valveRankingDetails"),
  page("valve-ranking", "ranking", isValveRankingTeamsRoute, "ranking", Object.freeze({ valveRanking: true })),
  page("top20", "top20", isTop20Route, "top20"),
  page("predictions", "predictions", isPredictionRoute, "predictions"),
  page("prospects", "prospects", isProspectsRoute, "prospects"),
  page("hall-of-fame-profile", "hof-profile", isHallOfFameDetailRoute, "hallOfFameProfile"),
  page("hall-of-fame", "hall-of-fame", isHallOfFameRoute, "hallOfFame"),
  page("player-awards", "awards", isPlayerAwardsRoute, "playerAwards"),
  page("player-explorer", "player-explorer", isPlayerExplorerRoute, "playerExplorer"),
  page("forum-thread", "forum-subpage", isForumSubpageRoute, "forumThread"),
  page("news-archive", "news-archive", family("/news/archive"), "newsArchive"),
  page("results", "results", exact("/results"), "results"),
  page("matches", "matches", (route) => route === "/matches" || isEventMatchesRoute(route), "matches"),
  page("match-detail", "match-detail", pattern(/^\/matches\/\d+(?:\/|$)/), "matchDetail"),
  page("events-archive", "events-archive", exact("/events/archive"), "eventsArchive"),
  page("events", "events", exact("/events"), "events"),
  page("event-detail", "event-detail", isEventOverviewRoute, "eventDetail"),
  page("profile", "profile", isEntityProfileRoute, "profile"),
  page("ranking", "ranking", family("/ranking/teams"), "ranking"),
  page("player-archive", "players", (route) => route === "/players" || family("/players/archive")(route), "playerArchive"),
  page("forums", "forums", exact("/forums"), "forums"),
  page("stats", "stats", exact("/stats"), "stats"),
  page("stats-match", "match-stats", isStatsMatchRoute, "statsMatch"),
  page("stats-team", "team-stats", isStatsTeamRoute, "statsTeam"),
  page("stats-player", "player-stats", pattern(/^\/stats\/players\/(?:compare(?:\/|$)|(?:(?:advanced|matches|events|career|weapon|clutches|multikills|opponents\/(?:team|lineup))\/)?\d+(?:\/|$))/), "statsPlayer"),
  page("stats-data", "stats-listing", isStatsDataRoute, "statsData"),
  page("major", "major", family("/major"), "major"),
  page("fantasy", "fantasy", exact("/fantasy"), "fantasy"),
  page("galleries", "galleries", exact("/galleries"), "galleries"),
  page("gallery-view", "gallery-view", (route) => route.startsWith("/gallery/view/"), "galleryView"),
  page("gallery-album", "gallery-album", pattern(/^\/gallery\/\d+(?:\/|$)/), "galleryAlbum"),
  page("article", "article", pattern(/^\/news\/\d+(?:\/|$)/), "article"),
  page("stats-leaderboards", "leaderboards", family("/stats/leaderboards"), "statsLeaderboards")
]);
const GENERIC_PAGE = page("generic", "generic", () => true, "generic");
const PAGE_ROOT_IDS = Object.freeze([...new Set([...PAGE_ROUTES, GENERIC_PAGE].map((page2) => page2.rootId))]);
const PAGE_ROOT_SELECTOR = PAGE_ROOT_IDS.map((id) => "#" + id).join(",");
function resolvePage(path) {
  const route = normalizeRoutePath(path);
  return PAGE_ROUTES.find((page2) => page2.matches(route)) || GENERIC_PAGE;
}
const hasDedicatedPageBuilder = (path) => resolvePage(path) !== GENERIC_PAGE;
const pageBuilderRootId = (path) => resolvePage(path).rootId;
export {
  GENERIC_PAGE,
  PAGE_ROOT_IDS,
  PAGE_ROOT_SELECTOR,
  PAGE_ROUTES,
  hasDedicatedPageBuilder,
  isEntityProfileRoute,
  isEventMatchesRoute,
  isEventOverviewRoute,
  isForumSubpageRoute,
  isHallOfFameDetailRoute,
  isHallOfFameRoute,
  isPlayerAwardsRoute,
  isPlayerExplorerRoute,
  isProspectsRoute,
  isSkinsRoute,
  isStatsDataRoute,
  statsTabPath,
  isStatsMatchRoute,
  isStatsTeamRoute,
  isTop20Route,
  isPredictionRoute,
  isValveRankingDetailsRoute,
  isValveRankingTeamsRoute,
  isWorldRankingDetailsRoute,
  normalizeRoutePath,
  pageBuilderRootId,
  resolvePage,
  usesNativeDocument
};
