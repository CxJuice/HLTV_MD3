import eventNavigationStyles from "../../../styles/core/navigation/installEventNavigationStyles.css";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { rememberEventHub } from "../../../data/event-hub.js";
import { isEventOverviewRoute, isEventMatchesRoute, normalizeRoutePath, statsTabPath } from "../../../core/routes.js";
import { eventTabRouteId } from "../../../core/navigation-routes.js";
import { navigationState, nativeLocation } from "../../../core/navigation-state.js";

export function installEventNavigationStyles() {
  let style = document.getElementById("hltv-md3-event-navigation-styles");
  if (!style) {
    style = document.createElement("style");
    style.id = "hltv-md3-event-navigation-styles";
  }
  style.textContent = eventNavigationStyles;
  document.head.append(style);
}

export function styleEventNavigation(nav) {
  if (!nav) return nav;
  nav.className = "md3-event-tab-nav";
  nav.setAttribute("aria-label", "Event navigation");
  nav.querySelectorAll("a[href]").forEach((link) => {
    const active = link.getAttribute("aria-current") === "page" || link.classList.contains("is-active");
    link.className = active ? "md3-event-tab-link is-active" : "md3-event-tab-link";
    if (active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  installEventNavigationStyles();
  return nav;
}

export function buildEventTabNavigation(source) {
  const sourceNav = source?.matches?.(".event-hub-bottom") ? source : source?.querySelector(".event-hub-bottom");
  const items = Array.from(sourceNav?.querySelectorAll("a[href]") || []);
  if (!items.length) return null;
  const nav = createElement("nav", "md3-event-tab-nav");
  nav.setAttribute("aria-label", "Event navigation");
  const currentUrl = new URL((navigationState.spaPageUrl || nativeLocation).href);
  const currentPath = currentUrl.pathname.replace(/\/+$/, "") || "/";
  const currentEventId = eventTabRouteId(currentUrl.href);
  const selected = items.find(item => {
    const target = new URL(item.getAttribute("href"), currentUrl);
    const eventStats = statsTabPath(currentPath) && normalizeRoutePath(target.pathname) === "/stats" && currentEventId;
    return target.origin === currentUrl.origin && (eventStats || (target.pathname.replace(/\/+$/, "") || "/") === currentPath) &&
      (target.search === currentUrl.search || Boolean(currentEventId && target.searchParams.get("event") === currentEventId));
  }) || items.find(item => item.classList.contains("active") || item.getAttribute("aria-current") === "page");
  items.forEach((item) => {
    const href = item.getAttribute("href");
    if (!href) return;
    const link = dataAnchor(href, "md3-event-tab-link", item.textContent.replace(/\s+/g, " ").trim());
    if (item === selected) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
    nav.append(link);
  });
  return nav.childElementCount ? styleEventNavigation(nav) : null;
}

export function buildEventTabContext(source) {
  const hub = source?.matches?.(".event-hub") ? source : source?.querySelector(".event-hub");
  if (!hub) return null;
  rememberEventHub(hub);
  const featured = hub.querySelector('a.event-hub-featured-playoff-match, a.event-hub-featured-match, a[href*="/matches/"]');
  const overview = hub.querySelector('.event-hub-bottom a[href*="/events/"]');
  const title = sourceText(hub, [".event-hub-title"]) || sourceText(featured, [".featured-playoff-match-name", ".featured-match-name"]) || overview?.textContent.replace(/\s+/g, " ").trim();
  if (!title) return null;
  const context = createElement("section", "md3-event-tab-context");
  context.setAttribute("aria-label", title + " event navigation");
  const hero = createElement("header", "md3-event-tab-context-hero");
  const banner = sourceImage(hub, ".event-hub-image", 1600);
  if (banner) {
    hero.classList.add("has-banner");
    appendDataImage(hero, banner, "md3-event-tab-context-banner", "", "eager");
  }
  const copy = createElement("div", "md3-event-tab-context-copy");
  const label = createElement("span", "md3-event-tab-context-label", "Event");
  label.hidden = Boolean(banner);
  copy.append(label);
  const { pathname } = navigationState.spaPageUrl || nativeLocation;
  const headingTag = isEventOverviewRoute(pathname) || isEventMatchesRoute(pathname) ? "h1" : "h2";
  const heading = createElement(headingTag, "md3-event-tab-context-title");
  const eventHref = hub.querySelector('a.event-hub-top[href^="/events/"]')?.getAttribute("href");
  heading.append(eventHref ? dataAnchor(eventHref, "md3-event-tab-context-title-link", title) : title);
  copy.append(heading);
  const stage = sourceText(featured, [".featured-playoff-match-stage"]);
  if (stage) copy.append(createElement("span", "md3-event-tab-context-stage", stage));
  hero.append(copy);
  const status = sourceText(hub, [".event-hub-indicator"]);
  if (status) hero.append(createElement("span", "md3-event-tab-context-status", status));
  context.append(hero);
  const nav = buildEventTabNavigation(hub);
  if (nav) {
    const tabs = createElement("div", "md3-event-tab-context-tabs");
    tabs.append(nav);
    context.append(tabs);
  }
  if (!nav && eventHref) installEventNavigationStyles();
  return nav || eventHref ? context : null;
}

export function buildEventOverviewSummary(source) {
  const hub = source?.matches?.(".event-hub") ? source : source?.querySelector(".event-hub");
  const metaSource = hub?.querySelector(".event-header-component");
  if (!metaSource) return null;
  const summary = createElement("section", "md3-event-overview-summary md3-event-tab-context-meta");
  summary.setAttribute("aria-label", "Event details");
  [
    ["Date", sourceText(metaSource, ["td.eventdate"])],
    ["Prize pool", sourceText(metaSource, ["td.prizepool"])],
    ["Teams", sourceText(metaSource, ["td.teamsNumber"])],
    ["Location", sourceText(metaSource, ["td.location"])]
  ].filter(([, value]) => value).forEach(([name, value]) => {
    const item = createElement("div", "md3-event-tab-context-meta-item");
    item.append(createElement("span", "md3-event-tab-context-meta-label", name));
    item.append(createElement("strong", "md3-event-tab-context-meta-value", value));
    summary.append(item);
  });
  return summary.childElementCount ? summary : null;
}
