import { resolvePage, statsTabPath } from "./routes.js";

// Only links that actually navigate belong here. Local Material tabs and
// hash panels keep their own activation, keyboard and history handlers.
const groups = [
  ".md3so-navigation", ".md3sl-categories", ".md3-event-tab-nav", ".stats-top-menu .tabs",
  ".md3p-type-tabs", ".md3r-tabs", ".md3p-profile-subnav", ".sub-navigation",
  ".md3e-status-nav", ".md3fant-tabs", ".md3s-nav", ".md3sl-nav", ".md3-major-nav",
  ".md3p-profile-types", ".md3hfp-profile-types", ".md3ms-view-links", ".md3ms-map-links",
  ".md3cal-regions", ".md3vd-metrics", ".md3s-directory-groups",
  ".event-hub-bottom", ".tab-holder", ".tabs", '[role="tablist"]'
];

export function isTabLink(link) {
  return !!link.closest(groups.join(",") + ',a[role="tab"],a.md3-event-tab-link,a.md3r-tab,a.md3p-type-tab');
}

export function statsTabPair(from, to) {
  const a = statsTabPath(from.pathname);
  const b = statsTabPath(to.pathname);
  if (a || b) return !!a && !!b;
  const builder = resolvePage(from.pathname).builder;
  if (!["statsPlayer", "statsTeam"].includes(builder) || resolvePage(to.pathname).builder !== builder) return false;
  const entity = url => url.pathname.match(/^\/stats\/(players|teams)\/(?:map\/\d+\/|(?:[a-z]+\/)*)(\d+)(?:\/|$)/)?.slice(1).join("/");
  if (from.pathname.startsWith("/stats/lineup") && to.pathname.startsWith("/stats/lineup")) return true;
  return !!entity(from) && entity(from) === entity(to);
}

export function canSwapStats(root) {
  if (!root || !root.querySelector(":scope > .stats-section")) return false;
  return !!root.querySelector(":scope > .md3ts-tools > #stats-sidebar");
}

export function restoreTabPosition(view, scroll, href) {
  view.scrollTo({ left: scroll[0], top: scroll[1], behavior: "instant" });
  const link = Array.from(view.document.querySelectorAll(groups.map(group => group + " a[href]").join(",")))
    .find(item => item.href === href && item.getClientRects().length);
  link?.focus({ preventScroll: true });
}
