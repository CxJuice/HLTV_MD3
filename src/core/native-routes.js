function normalizeRoutePath(path) {
  return String(path || "/").replace(/\/+$/, "") || "/";
}
export function isEventOverviewRoute(path) {
  const route = normalizeRoutePath(path);
  return /^\/events\/\d+(?:\/[^/]+)?$/.test(route) && !/^\/events\/\d+\/(?:matches|results|stats|overview)$/.test(route);
}
// Standalone layouts and interactive applications have no static article to rebuild.
function usesNativeDocument(path) {
  const route = normalizeRoutePath(path);
  return /^\/(?:app|awards|game\/(?:duel|high-low|grid|mystery))$/.test(route)
    || /^\/(?:pickems|awardshow)(?:\/|$)/.test(route)
    || /^\/fantasy\/\d+(?:\/|$)/.test(route)
    || /^\/sticker\/(?:design\/)?\d+(?:\/|$)/.test(route)
    // HLTV loads individual crates on demand and owns player inventory carousels.
    || /^\/skins\/(?:cases(?:\/|$)|player\/\d+(?:\/|$))/.test(route);
}

function usesNativeLayout(url) {
  return usesNativeDocument(url.pathname) ||
    (normalizeRoutePath(url.pathname) === "/live" && url.searchParams.get("fullscreen") === "1");
}

export { normalizeRoutePath, usesNativeDocument, usesNativeLayout };
