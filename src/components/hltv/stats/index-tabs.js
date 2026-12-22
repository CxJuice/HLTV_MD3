import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { buildEventTabContext, eventTabRouteId, location } from "../../../core/navigation.js";
import { normalizeRoutePath, statsTabPath } from "../../../core/routes.js";
import { safeStatsPageHref } from "./model.js";

const sections = [
  ["/stats", "Overview"], ["/stats/players", "Players"], ["/stats/teams", "Teams"],
  ["/stats/matches", "Matches"], ["/stats/events", "Events"], ["/stats/maps", "Maps"],
  ["/stats/leaderboards", "Leaderboards"], ["/stats/aces", "Aces"],
  ["/stats/events/clutches", "Clutches"], ["/stats/players/compare", "Compare"]
];

// The events list and comparison have event-aware links but no event hub.
// Keep only one public header across navigations, keyed by the event URL.
const hubKey = "hltv-md3-stats-event";
function rememberHub(hub, id) {
  const overview = hub.querySelector("a.event-hub-top")?.getAttribute("href");
  if (!id || !overview?.startsWith("/events/" + id + "/")) return;
  const data = {
    overview, title: hub.querySelector(".event-hub-title")?.textContent.trim(),
    status: hub.querySelector(".event-hub-indicator")?.textContent.trim(),
    banner: hub.querySelector(".event-hub-image")?.getAttribute("src"),
    tabs: Array.from(hub.querySelectorAll(".event-hub-bottom a[href]"), a => [a.getAttribute("href"), a.textContent.trim()])
  };
  try { window.sessionStorage.setItem(hubKey, JSON.stringify(data)); } catch { /* Storage may be disabled. */ }
}

function savedHub(id) {
  try {
    const data = JSON.parse(window.sessionStorage.getItem(hubKey));
    if (!data?.overview.startsWith("/events/" + id + "/") || !data.title) return null;
    const hub = createElement("div", "event-hub");
    const top = dataAnchor(data.overview, "event-hub-top");
    top.append(createElement("span", "event-hub-title", data.title), createElement("span", "event-hub-indicator", data.status));
    if (data.banner && new URL(data.banner, location.href).origin === "https://img-cdn.hltv.org") {
      const image = createElement("img", "event-hub-image");
      image.src = data.banner;
      top.append(image);
    }
    const tabs = createElement("div", "event-hub-bottom");
    for (const [href, label] of data.tabs) {
      if (safeStatsPageHref(href)) tabs.append(dataAnchor(href, "event-hub-link", label));
    }
    hub.append(top, tabs);
    return hub;
  } catch { return null; }
}

export function mountStatsEvent(source) {
  const root = source.parentElement;
  const hub = source.querySelector(".event-hub") || root.querySelector(":scope > .event-hub");
  const id = eventTabRouteId(source.querySelector(".stats-filter-chip-option[href]")?.href || location.href);
  const current = root.querySelector(":scope > .md3-event-tab-context");
  const overview = current?.querySelector(".md3-event-tab-context-title-link");
  if (id && overview && eventTabRouteId(overview.href) === id) {
    if (hub) hub.hidden = true;
    return;
  }
  current?.remove();
  if (hub) rememberHub(hub, id);
  const context = buildEventTabContext(hub || (id ? savedHub(id) : null));
  if (context) {
    if (hub) hub.hidden = true;
    root.prepend(context);
  } else if (id && normalizeRoutePath(location.pathname) !== "/stats") {
    // A direct link in a fresh tab has no previous header. Never block the
    // comparison inputs on this optional request or install a stale response.
    fetch("/stats?event=" + id, { credentials: "same-origin", signal: window.AbortSignal.timeout(8000) })
      .then(response => response.ok ? response.text() : "")
      .then(html => {
        if (!html || !source.isConnected || eventTabRouteId(location.href) !== id) return;
        const doc = new DOMParser().parseFromString(html, "text/html");
        const fetched = doc.querySelector(".event-hub");
        if (!fetched?.querySelector('a[href^="/events/' + id + '/"]')) return;
        rememberHub(fetched, id);
        const header = buildEventTabContext(fetched);
        if (header && !root.querySelector(":scope > .md3-event-tab-context")) root.prepend(header);
      }).catch(() => {});
  }
}

function scopedHref(href, eventId) {
  const url = new URL(href, location.href);
  if (eventId && !url.pathname.startsWith("/stats/events/clutches/") && !url.searchParams.has("event")) {
    url.searchParams.set("event", eventId);
  }
  return url.pathname + url.search;
}

export function addStatsTabs(hero, source, tools) {
  const navigation = createElement("nav", "md3so-navigation");
  const categories = createElement("nav", "md3sl-categories");
  navigation.setAttribute("aria-label", "Statistics sections");
  categories.setAttribute("aria-label", "Statistics categories");
  const current = normalizeRoutePath(location.pathname);
  const active = statsTabPath(current);
  const eventId = eventTabRouteId(location.href);
  const original = tools?.querySelector(".stats-sidebar:has(> .sidebar-single-line-item[href])");
  const links = new Map();
  for (const item of original?.querySelectorAll(":scope > .sidebar-single-line-item[href]") || []) {
    const href = safeStatsPageHref(item.getAttribute("href"));
    if (!href) continue;
    const path = normalizeRoutePath(new URL(href).pathname);
    if (!item.querySelector(".sub-tab")) {
      links.set(statsTabPath(path) || path, item);
      continue;
    }
    const link = dataAnchor(scopedHref(href, eventId), "md3so-nav-link", item.textContent.trim());
    if (path === current) link.setAttribute("aria-current", "page");
    categories.append(link);
  }
  const hub = source.querySelector(".event-hub");
  for (const [path, label] of sections) {
    const item = links.get(path);
    let href = item?.getAttribute("href") || path;
    if (!item && path === "/stats/aces" && !eventId) continue;
    if (!item && path === "/stats/events/clutches") {
      const event = hub?.querySelector(".event-hub-bottom a[href^='/events/']")?.getAttribute("href");
      const slug = event?.split("/")[3];
      if (active === path) href = current;
      else if (eventId && slug) href = path + "/" + eventId + "/all/" + slug;
      else continue;
    }
    const link = dataAnchor(scopedHref(href, eventId), "md3so-nav-link", label);
    if (path === active) link.setAttribute("aria-current", "page");
    navigation.append(link);
  }
  original?.closest(".sidebar-box")?.classList.add("md3so-original-nav");
  hero.querySelector(".md3ts-copy").after(navigation);
  if (categories.childElementCount) hero.append(categories);
}
