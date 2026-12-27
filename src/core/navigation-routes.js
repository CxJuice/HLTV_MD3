import { VM_SPA } from "./config.js";
import { usesNativeLayout } from "./native-routes.js";
import { isPlayerAwardsRoute, isPredictionRoute, statsTabPath, isStatsDataRoute, isStatsTeamRoute, normalizeRoutePath, resolvePage } from "./routes.js";
import { navigationState, nativeLocation } from "./navigation-state.js";

export function needsSiteRuntime(url) {
  const path = normalizeRoutePath(url.pathname);
  const { builder } = resolvePage(path);
  // HLTV binds table sorting, map charts and comparison search on document load.
  return builder === "valveRankingEvent" || isPlayerAwardsRoute(path) || isStatsDataRoute(path) || isStatsTeamRoute(path) || isPredictionRoute(path) ||
    (path.startsWith("/stats/players/") && builder === "statsPlayer") ||
    ["/players/explore", "/game/timeline", "/live", "/calendar", "/contact"].includes(path) ||
    /^\/(?:skins|major|fantasy|profile|groups|inbox)(?:\/|$)/.test(path);
}

export function canNavigateSameDocument(url) {
  if (usesNativeLayout(url) || url.username || url.password) return false;
  if (!VM_SPA && (needsSiteRuntime(url) || /^\/major(?:\/|$)/.test(nativeLocation.pathname) || isStatsTeamRoute(nativeLocation.pathname))) return false;
  return url.origin === nativeLocation.origin && /^https?:$/.test(url.protocol) && !url.searchParams.has("hltv-md3-source") && !/^\/(?:api|login|logout|signup|upload|auth|oauth|download|rss|img|scripts|assets)(?:\/|$)/i.test(url.pathname) && !/\.(?:pdf|zip|png|jpe?g|gif|svg|webp|mp4|webm|js|css)$/i.test(url.pathname);
}

export function eventTabRouteId(value) {
  let url;
  try {
    url = new URL(value, navigationState.spaCommittedUrl || nativeLocation.href);
  } catch (_) {
    return "";
  }
  const eventPath = url.pathname.match(/^\/events\/(\d+)(?:\/[^/]+)?\/?$/);
  if (eventPath) return eventPath[1];
  const clutch = url.pathname.match(/^\/stats\/events\/clutches\/(\d+)(?:\/|$)/);
  if (clutch) return clutch[1];
  if (/^\/results\/?$/.test(url.pathname) || statsTabPath(url.pathname)) {
    const ids = url.searchParams.getAll("event");
    const eventId = ids.length === 1 ? ids[0] : "";
    return /^\d+$/.test(eventId) ? eventId : "";
  }
  return "";
}

export function isEventTabNavigation(from, to) {
  const fromId = eventTabRouteId(from);
  return Boolean(fromId && fromId === eventTabRouteId(to));
}
