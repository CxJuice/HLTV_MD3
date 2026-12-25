import { showLoadFailure } from "./load-failure.js";
import { showTabLoading } from "../components/communication/tab-loading.js";
import tabLoadingStyles from "../components/communication/tab-loading.css";
import { protectInterface } from "./browser-translation.js";
import { isSecurityChallenge } from "./security-challenge.js";
import { createNativeButton } from "../components/actions/native-button.js";
import css0 from "../styles/core/navigation/installEventNavigationStyles.css";
import { createElement } from "../components/foundation/element.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText, sourceImage } from "../data/source.js";
import { appendDataImage } from "../components/media/image.js";
import { isPlayerAwardsRoute, isPredictionRoute, statsTabPath, isStatsDataRoute, isStatsTeamRoute, isEventOverviewRoute, isEventMatchesRoute, pageBuilderRootId, normalizeRoutePath, resolvePage } from "./routes.js";

import { pageState } from "./page-state.js";
import { majorState } from "../components/hltv/major/state.js";
import { calendarState } from "../components/hltv/calendar/state.js";
import { genericState } from "../components/hltv/generic/state.js";
import { skinsState } from "../components/hltv/skins/state.js";
import { playerAwardsState } from "../components/hltv/player-awards/state.js";
import { updateMatchesFilterSectionState } from "../components/hltv/matches/update-matches-filter-section-state.js";
import { buildMatchesSchedule } from "../components/hltv/matches/schedule.js";
import { refreshMatchesCalendar } from "../components/hltv/matches/refresh-matches-calendar.js";
import { updateMatchesDateRangeFields } from "../components/hltv/matches/update-matches-date-range-fields.js";
import { decorateColumns, decoratePageFamily, decorateNavigation, decorateEventNavigation } from "../layout/shell.js";
import { syncSettingsRoute } from "../components/app/theme-settings.js";
import { installThemeButton, applyTheme } from "./theme.js";
import { installStructuralStyles } from "../layout/structural.js";
import { installHomeMediaStyles } from "../layout/home-media.js";
import { installMd3ComponentStyles } from "../components/styles/sitewide.js";
import { installMd3Navigation } from "../components/app/navigation.js";
import { accountProfile, accountSelector } from "../components/app/account.js";
import { rebuildCurrentPage } from "./router.js";
import { installBackToTop } from "../components/app/back-to-top.js";
import { rebuildFooter } from "../components/app/footer.js";
import { installDisclosurePersistence } from "../components/state/disclosures.js";
import { markThemeUiRoots, startupState, startupPageKey, releaseStartupCover, beginStartupCover, commitStartupPageRender } from "./startup.js";
import { eventPanelFor, buildEventPanel } from "./event-panel.js";
import { resourcesState, PageResourceScope } from "./resources.js";
import { VM_SPA } from "./config.js";
import { usesNativeLayout } from "./native-routes.js";
import { rememberEventHub } from "../data/event-hub.js";
import { clearPageDataCache, prefetchTab, requestNavigation } from "./data-client.js";
import { notifyRouteOwner, prepareRouteFrame, requestParentRoute, routeOwner } from "./route-frame.js";
import { isTabLink, tabLoadingAnchor, statsTabPair, canSwapStats, restoreTabPosition, beginEventTabMotion } from "./tab-routing.js";
import { installParsedPins, supportsParsedPins } from "../components/hltv/matches/parsed-pins.js";
const navigationState = {};
const nativeLocation = window.location;
navigationState.spaPageUrl = null;
const location = new Proxy({}, {
  get(_target, key) {
    if (key === "assign" || key === "replace") return (value) => {
      const url = new URL(value, location.href);
      if (navigationState.spaRuntimeReady && canNavigateSameDocument(url)) void navigateSameDocument(url.href, { history: key === "replace" ? "replace" : "push" });
      else nativeLocation[key](url.href);
    };
    if (key === "reload") return nativeLocation.reload.bind(nativeLocation);
    return navigationState.spaPageUrl ? navigationState.spaPageUrl[key] : nativeLocation[key];
  }
});
navigationState.spaNavigation = null;
navigationState.spaSequence = 0;
navigationState.spaRuntimeReady = false;
navigationState.spaRefreshRegions = () => {
};
navigationState.spaPauseRegions = () => {
};
navigationState.spaLoading = null;
navigationState.spaSyncingHash = false;
navigationState.spaCommittedUrl = nativeLocation.href;
const spaDocumentId = "md3-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);
const pageHistory = {
  pushState(state, unused, url) {
    this.write("pushState", state, unused, url);
  },
  replaceState(state, unused, url) {
    this.write("replaceState", state, unused, url);
  },
  write(method, state, unused, url) {
    if (navigationState.spaPageUrl) {
      if (url != null) navigationState.spaPageUrl = new URL(url, navigationState.spaPageUrl.href);
      return;
    }
    window.history[method]({ ...state, hltvMd3Spa: true }, unused, url);
    navigationState.spaCommittedUrl = nativeLocation.href;
  }
};
function needsSiteRuntime(url) {
  const path = normalizeRoutePath(url.pathname);
  // HLTV binds table sorting, map charts and comparison search on document load.
  return resolvePage(path).builder === 'valveRankingEvent' || isPlayerAwardsRoute(path) || isStatsDataRoute(path) || isStatsTeamRoute(path) || isPredictionRoute(path) ||
    (path.startsWith("/stats/players/") && resolvePage(path).builder === "statsPlayer") ||
    ["/players/explore", "/game/timeline", "/live", "/calendar"].includes(path) ||
    /^\/(?:skins|major|fantasy|profile|groups|inbox)(?:\/|$)/.test(path);
}
function canNavigateSameDocument(url) {
  if (usesNativeLayout(url) || url.username || url.password) return false;
  if (!VM_SPA && (needsSiteRuntime(url) || /^\/major(?:\/|$)/.test(nativeLocation.pathname) || isStatsTeamRoute(nativeLocation.pathname))) return false;
  return url.origin === nativeLocation.origin && /^https?:$/.test(url.protocol) && !url.searchParams.has("hltv-md3-source") && !/^\/(?:api|login|logout|signup|upload|auth|oauth|download|rss|img|scripts|assets)(?:\/|$)/i.test(url.pathname) && !/\.(?:pdf|zip|png|jpe?g|gif|svg|webp|mp4|webm|js|css)$/i.test(url.pathname);
}
function eventTabRouteId(value) {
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
function isEventTabNavigation(from, to) {
  const fromId = eventTabRouteId(from);
  return Boolean(fromId && fromId === eventTabRouteId(to));
}
function installEventNavigationStyles() {
  let style = document.getElementById("hltv-md3-event-navigation-styles");
  if (!style) {
    style = document.createElement("style");
    style.id = "hltv-md3-event-navigation-styles";
  }
  style.textContent = css0;
  document.head.append(style);
}
function styleEventNavigation(nav) {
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
function buildEventTabNavigation(source) {
  const sourceNav = source?.matches?.(".event-hub-bottom") ? source : source?.querySelector(".event-hub-bottom");
  const items = Array.from(sourceNav?.querySelectorAll("a[href]") || []);
  if (!items.length) return null;
  const nav = createElement("nav", "md3-event-tab-nav");
  nav.setAttribute("aria-label", "Event navigation");
  const currentUrl = new URL(location.href);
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
function buildEventTabContext(source) {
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
  const headingTag = isEventOverviewRoute(location.pathname) || isEventMatchesRoute(location.pathname) ? "h1" : "h2";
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
function buildEventOverviewSummary(source) {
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
function showNavigationLoading(tab = false, view = window, anchor = null) {
  navigationState.dismissTabLoading?.();
  navigationState.dismissTabLoading = null;
  if (!document.getElementById("hltv-md3-navigation-loading-style")) {
    const style = document.createElement("style");
    style.id = "hltv-md3-navigation-loading-style";
    style.textContent = `
        html.hltv-md3-route-loading,html[data-hltv-md3-framed="true"] { overflow:hidden!important; }
        /* Only the visible document needs a scrollbar gutter. */
        html[data-hltv-md3-framed="true"] { scrollbar-gutter:auto!important; }
        html[data-hltv-md3-framed="true"]:not(.hltv-md3-route-loading) body { display:none!important; }
        #hltv-md3-navigation-loading { position:fixed!important; inset:var(--md3-route-header-height,64px) 0 0!important;
          z-index:2147483646!important; margin:0!important; border:0!important; padding:32px;box-sizing:border-box;
          background:var(--md-sys-color-surface,#f8f8ff);color:var(--md-sys-color-on-surface,#191b23);
          font:500 14px/1.5 system-ui,sans-serif;visibility:visible!important;display:grid;align-content:center;justify-items:center;gap:16px; }
        #hltv-md3-navigation-loading[hidden] { display:none!important; }
        #hltv-md3-navigation-loading p { margin:0; }
        #hltv-md3-navigation-loading .md3-route-spinner { width:28px;height:28px;border:3px solid var(--md-sys-color-outline-variant,#c6c6d2);
          border-top-color:var(--md-sys-color-primary,#465bb5);border-radius:50%;animation:hltv-md3-startup-spin .8s linear infinite; }
        #hltv-md3-navigation-loading button { min-height:40px;padding:0 20px;border:0;border-radius:999px;
          background:var(--md-sys-color-primary-container,#e0e3fa);color:var(--md-sys-color-on-primary-container,#191b23);font:inherit;cursor:pointer; }
        ${tabLoadingStyles}
        #hltv-md3-navigation-progress { position:fixed!important;inset:0 0 auto!important;z-index:2147483647!important;height:3px!important;overflow:hidden!important;
          margin:0!important;padding:0!important;border:0!important;background:color-mix(in srgb,var(--md-sys-color-primary,#465bb5) 16%,transparent)!important;pointer-events:none!important; }
        #hltv-md3-navigation-progress::before { content:"";display:block;width:34%;height:100%;background:var(--md-sys-color-primary,#465bb5);
          animation:hltv-md3-route-progress 1.05s cubic-bezier(.4,0,.2,1) infinite; }
        @keyframes hltv-md3-route-progress { 0% { transform:translateX(-110%); } 55% { transform:translateX(185%); } 100% { transform:translateX(320%); } }
        #hltv-md3-event-detail-root,#hltv-md3-matches-root,#hltv-md3-results-root,#hltv-md3-stats-root { view-transition-name:hltv-md3-event-route-content; }
        ::view-transition-old(hltv-md3-event-route-content) { animation:hltv-md3-event-route-out 150ms ease both; }
        ::view-transition-new(hltv-md3-event-route-content) { animation:hltv-md3-event-route-in 190ms ease both; }
        @keyframes hltv-md3-event-route-out { to { opacity:0; transform:translateY(-3px); } }
        @keyframes hltv-md3-event-route-in { from { opacity:0; transform:translateY(3px); } to { opacity:1; transform:none; } }
        html.hltv-md3-route-loading #hltv-md3-startup-cover { display:none!important; }
        html.hltv-md3-route-loading body { pointer-events:auto!important; }
        html.hltv-md3-route-loading body [data-hltv-md3-ui="true"]:not(#hltv-md3-appbar):not(#hltv-md3-navigation-bar),
        html.hltv-md3-route-loading body [data-hltv-md3-ui="true"]:not(#hltv-md3-appbar):not(#hltv-md3-navigation-bar) * { visibility:hidden!important;pointer-events:none!important; }
        html.hltv-md3-route-loading #hltv-md3-appbar { z-index:2147483647!important; }
        @media(prefers-reduced-motion:reduce) {
          #hltv-md3-navigation-loading .md3-route-spinner,#hltv-md3-navigation-progress::before { animation:none; }
          ::view-transition-old(hltv-md3-event-route-content),::view-transition-new(hltv-md3-event-route-content) { animation-duration:1ms; }
        }
      `;
    document.documentElement.append(style);
  }
  if (tab) {
    navigationState.dismissTabLoading = showTabLoading(view, anchor, cancelSameDocumentNavigation);
    return;
  }
  if (!navigationState.spaLoading) {
    navigationState.spaLoading = document.createElement("section");
    navigationState.spaLoading.id = "hltv-md3-navigation-loading";
    protectInterface(navigationState.spaLoading);
    document.documentElement.append(navigationState.spaLoading);
  }
  navigationState.spaLoading.setAttribute("aria-label", "Loading HLTV page");
  const bar = document.getElementById("hltv-md3-appbar");
  const headerHeight = navigationState.frame ? 0 : Math.max(0, bar?.getBoundingClientRect().bottom || 64);
  document.documentElement.style.setProperty("--md3-route-header-height", headerHeight + "px");
  const spinner = document.createElement("span");
  spinner.className = "md3-route-spinner";
  spinner.setAttribute("aria-hidden", "true");
  const label = document.createElement("p");
  label.textContent = "Loading HLTV…";
  label.setAttribute("role", "status");
  const cancel = createNativeButton({ className: "", label: void 0 });
  cancel.type = "button";
  cancel.textContent = "Cancel";
  cancel.addEventListener("click", () => cancelSameDocumentNavigation());
  navigationState.spaLoading.replaceChildren(spinner, label, cancel);
  navigationState.spaLoading.hidden = false;
  document.documentElement.classList.add("hltv-md3-route-loading");
}
function closeNavigationLoading() {
  if (navigationState.spaLoading) navigationState.spaLoading.hidden = true;
  navigationState.dismissTabLoading?.();
  navigationState.dismissTabLoading = null;
  document.documentElement.classList.remove("hltv-md3-route-loading");
}
function resetPageBuilderState() {
  pageState.matchCardsBySource = /* @__PURE__ */ new WeakMap();
  pageState.selectedMatchDateRange = { start: "", end: "" };
  pageState.draftMatchDateRange = { start: "", end: "" };
  pageState.selectedMatchCalendarMonth = "";
  pageState.activeProfilePanelRefresh = null;
  majorState.majorRefreshTimer = 0;
  calendarState.calendarRefreshTimer = 0;
  genericState.genericPageRefreshTimer = 0;
  skinsState.skinsPageRefreshTimer = 0;
  playerAwardsState.awardsRefreshTimer = 0;
}
function capturePageBuilderState() {
  return {
    matchCardsBySource: pageState.matchCardsBySource,
    selectedMatchDateRange: pageState.selectedMatchDateRange,
    draftMatchDateRange: pageState.draftMatchDateRange,
    selectedMatchCalendarMonth: pageState.selectedMatchCalendarMonth,
    activeProfilePanelRefresh: pageState.activeProfilePanelRefresh,
    majorRefreshTimer: majorState.majorRefreshTimer,
    calendarRefreshTimer: calendarState.calendarRefreshTimer,
    genericPageRefreshTimer: genericState.genericPageRefreshTimer,
    skinsPageRefreshTimer: skinsState.skinsPageRefreshTimer,
    awardsRefreshTimer: playerAwardsState.awardsRefreshTimer
  };
}
function restorePageBuilderState(state) {
  ({
    matchCardsBySource: pageState.matchCardsBySource,
    selectedMatchDateRange: pageState.selectedMatchDateRange,
    draftMatchDateRange: pageState.draftMatchDateRange,
    selectedMatchCalendarMonth: pageState.selectedMatchCalendarMonth,
    activeProfilePanelRefresh: pageState.activeProfilePanelRefresh,
    majorRefreshTimer: majorState.majorRefreshTimer,
    calendarRefreshTimer: calendarState.calendarRefreshTimer,
    genericPageRefreshTimer: genericState.genericPageRefreshTimer,
    skinsPageRefreshTimer: skinsState.skinsPageRefreshTimer,
    awardsRefreshTimer: playerAwardsState.awardsRefreshTimer
  } = state);
}
function captureNavigationView() {
  const root = document.getElementById("hltv-md3-matches-root");
  if (!root) return null;
  return { matches: {
    range: { ...pageState.selectedMatchDateRange },
    month: pageState.selectedMatchCalendarMonth,
    selected: Array.from(root.querySelectorAll(".md3m-checkbox")).filter((control) => control.checked).map((control) => control.dataset.sourceFilterId),
    timeSort: root.querySelector(".md3m-sort-button.is-active")?.dataset.md3SortTime === "true"
  } };
}
function restoreNavigationView(view) {
  const saved = view?.matches;
  const root = document.getElementById("hltv-md3-matches-root");
  const source = document.querySelector(".matches-v4");
  if (!saved || !root || !source) return;
  pageState.selectedMatchDateRange = { ...saved.range };
  pageState.draftMatchDateRange = { ...saved.range };
  pageState.selectedMatchCalendarMonth = saved.month || "";
  const selected = new Set(saved.selected || []);
  root.querySelectorAll(".md3m-checkbox").forEach((control) => {
    control.checked = selected.has(control.dataset.sourceFilterId);
    control.classList.toggle("is-checked", control.checked);
    const original = source.querySelector('input[id="' + CSS.escape(control.dataset.sourceFilterId) + '"]');
    if (original) original.checked = control.checked;
  });
  root.querySelectorAll(".md3m-filter-section").forEach(updateMatchesFilterSectionState);
  root.querySelectorAll(".md3m-sort-button").forEach((button) => {
    const active = button.dataset.md3SortTime === "true" === Boolean(saved.timeSort);
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  root.querySelector(".md3m-schedule")?.replaceWith(buildMatchesSchedule(source));
  const calendar = root.querySelector(".md3m-calendar");
  if (calendar) refreshMatchesCalendar(calendar, source);
  updateMatchesDateRangeFields(root);
}
function applyBodyAttributes(attributes) {
  Array.from(document.body.attributes).forEach((attribute) => document.body.removeAttribute(attribute.name));
  attributes.forEach(([name, value]) => document.body.setAttribute(name, value));
}
function prepareNavigationSource(parsed, url, statsPanel = false) {
  if (!parsed.querySelector(".colCon, .contentCol, .widthControl")) throw new Error("The destination did not return an HLTV content page.");
  const title = parsed.title || "HLTV";
  // Keep inert heatmap coordinates for the stats renderer, never executable scripts.
  for (const data of parsed.querySelectorAll('.stats-match script.heatmap-data[type="application/json"]')) {
    const payload = parsed.createElement("div");
    payload.className = "heatmap-data";
    payload.hidden = true;
    payload.textContent = data.textContent;
    data.replaceWith(payload);
  }
  parsed.querySelectorAll('script, base, meta[http-equiv="refresh" i], object, embed').forEach((node) => node.remove());
  parsed.querySelectorAll("*").forEach((node) => {
    for (const name of node.getAttributeNames()) {
      if (/^on/i.test(name) || name === "srcdoc" || name === "autofocus") node.removeAttribute(name);
      else if (["href", "src", "action", "poster"].includes(name)) {
        const value = node.getAttribute(name);
        try {
          const target = new URL(value, url);
          if (/^javascript:/i.test(target.protocol)) node.removeAttribute(name);
          else if (value && !value.startsWith("#")) {
            // Builders use root-relative HLTV href selectors. Resolve relative
            // URLs against the destination before committing its history entry.
            const local = name === "href" && target.origin === nativeLocation.origin &&
              !target.username && !target.password && !target.pathname.startsWith("//");
            const resolved = local ? target.pathname + target.search + target.hash : target.href;
            if (value !== resolved) node.setAttribute(name, resolved);
          }
        } catch (_) {
          node.removeAttribute(name);
        }
      }
    }
  });
  // The native runtime formats its own timestamps. Do not rewrite a document
  // that will be discarded in favour of a live frame.
  if (requiresDocumentLoad(parsed.body) || (!statsPanel && needsSiteRuntime(url))) return null;
  // The builders copy image URLs into their own cards. Avoid fetching the
  // hidden source images as well, while respecting explicit loading priorities.
  for (const image of parsed.body.querySelectorAll('img:not([loading]):not([fetchpriority="high" i])')) {
    image.loading = "lazy";
  }
  const sourceStyles = Array.from(parsed.head.querySelectorAll('style,link[rel="stylesheet"]'));
  // Most timestamps only use numbers. Share named date formatters across this
  // navigation, without retaining a stale time zone across later navigations.
  const formatters = new Map();
  const named = (token, date) => {
    let formatter = formatters.get(token);
    if (!formatter) {
      const field = token[0] === "M" ? "month" : "weekday";
      formatter = new Intl.DateTimeFormat("en-US", { [field]: token.length === 4 ? "long" : "short" });
      formatters.set(token, formatter);
    }
    return formatter.format(date);
  };
  const two = (value) => String(value).padStart(2, "0");
  parsed.querySelectorAll("[data-unix][data-time-format]").forEach((node) => {
    // Search uses a single year token for the full local year.
    const format = node.getAttribute("data-time-format").replace(/^y-MM-dd$/, "yyyy-MM-dd");
    if (!/^(?:yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|EEE|HH|H|mm|ss|[\s:.,/\-])+$/u.test(format)) return;
    const date = new Date(Number(node.getAttribute("data-unix")));
    if (!Number.isFinite(date.getTime())) return;
    const tokens = {
      yyyy: String(date.getFullYear()),
      yy: String(date.getFullYear()).slice(-2),
      MM: two(date.getMonth() + 1),
      M: String(date.getMonth() + 1),
      dd: two(date.getDate()),
      d: String(date.getDate()),
      HH: two(date.getHours()),
      H: String(date.getHours()),
      mm: two(date.getMinutes()),
      ss: two(date.getSeconds())
    };
    node.textContent = format.replace(/yyyy|EEEE|MMMM|MMM|EEE|yy|MM|dd|HH|mm|ss|M|d|H/g, (token) => tokens[token] ?? named(token, date));
  });
  return { title, body: parsed.body, sourceStyles };
}
function installParsedSourceAdapters() {
  if (VM_SPA) installParsedPins();
  document.querySelectorAll(".tab[data-content-id]").forEach((tab) => tab.addEventListener("click", () => {
    const tabs = Array.from(tab.parentElement.querySelectorAll(".tab[data-content-id]"));
    tabs.forEach((item) => {
      const selected = item === tab;
      item.classList.toggle("active", selected);
      const panel = document.getElementById(item.dataset.contentId);
      if (panel) {
        panel.classList.toggle("hidden", !selected);
        panel.hidden = !selected;
      }
    });
    // Material tabs can emit change after popstate finishes. Re-pushing the
    // restored hash at that point would discard the browser's forward entry.
    const hash = "#tab-" + tab.dataset.contentId;
    if (navigationState.spaNavigation?.phase !== "render" && !navigationState.spaSyncingHash && nativeLocation.hash !== hash) {
      pageHistory.pushState(window.history.state, "", hash);
    }
  }));
  document.querySelectorAll('[data-target^="#"]').forEach((item) => item.addEventListener("click", () => {
    const target = document.querySelector(item.getAttribute("data-target"));
    if (!target) return;
    Array.from(item.parentElement.children).filter((node) => node.hasAttribute("data-target")).forEach((node) => {
      const selected = node === item;
      node.classList.toggle("selected", selected);
      node.classList.toggle("active", selected);
      const panel = document.querySelector(node.getAttribute("data-target"));
      if (panel) {
        panel.hidden = !selected;
        panel.classList.toggle("hidden", !selected);
      }
    });
  }));
  document.querySelectorAll("#clear-all,.matches-sidebar-filter-clear-all").forEach((clear) => clear.addEventListener("click", () => {
    const section = clear.id === "clear-all" ? document.querySelector(".matches-v4") : clear.closest(".matches-filter-section");
    section?.querySelectorAll('input[type="checkbox"]').forEach((input) => {
      input.checked = false;
    });
    section?.dispatchEvent(new Event("change", { bubbles: true }));
  }));
  document.querySelectorAll("[matches-sort-by-toggle]").forEach((toggle) => toggle.addEventListener("click", () => {
    document.querySelectorAll("[matches-sort-by-toggle]").forEach((item) => item.classList.toggle("active", item === toggle));
  }));
  document.querySelectorAll("[star-filter-icon]").forEach((icon) => icon.addEventListener("click", () => {
    const enabled = icon.getAttribute("star-filter-icon") !== "enable";
    document.querySelectorAll("[star-filter-icon]").forEach((item) => {
      item.style.display = item.getAttribute("star-filter-icon") === "enable" === enabled ? "" : "none";
    });
    const input = document.querySelector("#star-selected");
    if (input) {
      input.checked = enabled;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }
  }));
}
function rebuildNavigationDestination() {
  decorateColumns();
  decoratePageFamily();
  decorateNavigation();
  installThemeButton();
  installStructuralStyles();
  installHomeMediaStyles();
  installMd3ComponentStyles();
  installMd3Navigation();
  rebuildCurrentPage();
  decorateEventNavigation();
  installBackToTop();
  applyTheme();
  rebuildFooter();
  installDisclosurePersistence();
  markThemeUiRoots();
}
function restoreNavigationTransaction(transaction) {
  transaction.eventMotion?.();
  transaction.eventMotion = null;
  if (!transaction.snapshot) return;
  navigationState.spaPauseRegions();
  resourcesState.activePageScope.dispose();
  const snapshot = transaction.snapshot;
  for (const [slot, node] of snapshot.nativeSlots) slot.replaceWith(node);
  document.body.replaceChildren(snapshot.content);
  applyBodyAttributes(snapshot.attributes);
  document.title = snapshot.title;
  transaction.addedHeadNodes.forEach((node) => node.remove());
  restorePageBuilderState(snapshot.builderState);
  resourcesState.activePageScope = snapshot.scope;
  navigationState.spaPageUrl = null;
  decoratePageFamily();
  startupState.startupNavigationTarget = startupPageKey(snapshot.url);
  startupState.startupPageBuildPending = false;
  startupState.startupCoverFallbackElapsed = false;
  startupState.startupPaintSignature = "";
  startupState.startupStablePaints = 0;
  startupState.startupComponentRoot = null;
  startupState.startupComponentWait = null;
  window.scrollTo(snapshot.scrollX, snapshot.scrollY);
  transaction.snapshot = null;
  if (!navigationState.frame) navigationState.spaRefreshRegions();
  if (!transaction.traversing && transaction.options.history !== "pop" && nativeLocation.href !== snapshot.url) window.history.replaceState(snapshot.historyState, "", snapshot.url);
  resourcesState.activePageScope.resume();
  releaseStartupCover();
}
function cancelSameDocumentNavigation() {
  const transaction = navigationState.spaNavigation;
  if (!transaction) {
    closeNavigationLoading();
    return;
  }
  const leaving = transaction.phase === "leaving";
  transaction.phase = "cancelled";
  transaction.controller.abort();
  if (leaving) window.stop();
  transaction.rejectReady?.(new DOMException("Navigation cancelled", "AbortError"));
  restoreNavigationTransaction(transaction);
  if (!transaction.traversing && transaction.options.history === "pop" && nativeLocation.href !== navigationState.spaCommittedUrl) {
    window.history.replaceState({ hltvMd3Spa: true }, "", navigationState.spaCommittedUrl);
  }
  navigationState.spaNavigation = null;
  delete document.documentElement.dataset.hltvMd3NavigationTarget;
  document.documentElement.dataset.hltvMd3SpaPhase = "idle";
  closeNavigationLoading();
}
// A document request outlives the fetch that selected it. Keep the old UI
// covered through commit, including when the response is slow or redirected.
function loadDestinationDocument(transaction, destination) {
  if (navigationState.spaNavigation !== transaction) return;
  const root = document.documentElement;
  if (!root.classList.contains("hltv-md3-route-loading") || transaction.phase === "error") showNavigationLoading();
  transaction.phase = "leaving";
  root.dataset.hltvMd3SpaPhase = "leaving";
  if (transaction.controller.signal.aborted) transaction.controller = new AbortController();
  const { signal } = transaction.controller;
  const restore = () => {
    if (navigationState.spaNavigation !== transaction || transaction.phase !== "leaving") return;
    // A stopped navigation or a page restored from BFCache has no request to cancel.
    transaction.phase = "restored";
    cancelSameDocumentNavigation();
  };
  window.addEventListener("pageshow", event => { if (event.persisted) restore(); }, { signal });
  window.navigation?.addEventListener("navigateerror", restore, { signal });
  try {
    if (["pop", "replace"].includes(transaction.options.history)) nativeLocation.replace(destination);
    else nativeLocation.assign(destination);
  } catch {
    transaction.retryInDocument = true;
    navigationError(transaction);
  }
}
function requiresDocumentLoad(body) {
  // A session change requires fresh site listeners, including login and logout.
  if (accountProfile(body) !== accountProfile(document)) return true;
  // Parsed articles have no HLTV listeners for selection and vote submission.
  if (body.querySelector(".news-vote[data-news-vote-id]")) return true;
  if (body.querySelector(".matches-v4 [data-match-pin-btn]") && (!VM_SPA || !supportsParsedPins(body))) return true;
  if (body.querySelector(".match-page #scoreboardElement, .match-page [data-live-demo-script], .match-page [data-scorebot-id], .matches-v4 .liveMatchesSection .match-wrapper, .matches-v4 .match-wrapper[live=true], .matches-v4 .expand-match-btn")) return true;
  const countdown = body.querySelector(".match-page [data-time-countdown]");
  if (!countdown) return false;
  // Only the native countdown with a known future start has a local renderer.
  return !countdown.matches(".teamsBox .countdown") || !(Number(countdown.dataset.unix) > Date.now()) ||
    /live|postponed|cancel|delay|over/i.test(countdown.textContent);
}
function navigationError(transaction) {
  if (transaction.phase === "frame") {
    transaction.controller.abort();
    transaction.frameFailed = true;
  }
  transaction.phase = "error";
  restoreNavigationTransaction(transaction);
  document.documentElement.dataset.hltvMd3SpaPhase = "error";
  // Replace the panel loader with the full recovery controls on failure.
  if (!document.documentElement.classList.contains("hltv-md3-route-loading")) showNavigationLoading();
  showLoadFailure(navigationState.spaLoading, {
    destination: transaction.url,
    reloadPage: transaction.frameFailed ? () => loadDestinationDocument(transaction, transaction.url) : null,
    retry: () => {
      if (transaction.retryInDocument) {
        loadDestinationDocument(transaction, transaction.url);
      } else void navigateSameDocument(transaction.url, transaction.options);
    },
    stay: cancelSameDocumentNavigation
  });
}
async function renderNavigationDestination(transaction, source, destination, options) {
  const htmlRoot = document.documentElement;
  const content = document.createDocumentFragment();
  const snapshot = {
    content,
    nativeSlots: [],
    attributes: Array.from(document.body.attributes, (attribute) => [attribute.name, attribute.value]),
    title: document.title,
    url: navigationState.spaCommittedUrl,
    historyState: window.history.state,
    scope: resourcesState.activePageScope,
    builderState: capturePageBuilderState(),
    scrollX: window.scrollX,
    scrollY: window.scrollY
  };
  transaction.snapshot = snapshot;
  transaction.renderStartedAt = performance.now();
  navigationState.spaPauseRegions();
  snapshot.scope.pause();
  while (document.body.firstChild) content.append(document.body.firstChild);
  resourcesState.activePageScope = new PageResourceScope();
  navigationState.spaPageUrl = destination;
  transaction.phase = "render";
  htmlRoot.dataset.hltvMd3SpaPhase = "render";
  resetPageBuilderState();
  applyBodyAttributes(Array.from(source.body.attributes, (attribute) => [attribute.name, attribute.value]));
  document.body.dataset.hltvMd3SpaSource = "true";
  // Adopt the sanitized nodes once. Only the previous page needs a rollback copy.
  document.body.append(...Array.from(source.body.childNodes));
  // HLTV caches the overlay at startup, then binds the trigger and form on first use.
  // Imported markup has no listeners. Retain the native nodes and their rollback slots.
  const retainNative = (selector, appendIfMissing = false) => {
    const node = content.querySelector(selector);
    const destinationNode = document.querySelector(selector);
    if (!node || (!destinationNode && !appendIfMissing)) return;
    const slot = document.createComment(selector);
    snapshot.nativeSlots.push([slot, node]);
    node.replaceWith(slot);
    if (destinationNode) destinationNode.replaceWith(node);
    else document.body.append(node);
  };
  retainNative("#overlay", true);
  // Native message and notification handlers belong to the signed-in header.
  // Never carry a previous account's controls across a session change.
  const previous = accountProfile(content);
  if (previous && previous === accountProfile(document)) retainNative(accountSelector);
  retainNative("#navBarContainerFull .navsignin");
  retainNative(".fixed-overlay-popup-content-con#loginpopup");
  retainNative(".fixed-overlay-popup-content-con#forgotpopup");
  // Scroll only after commit, so we never force layout on the unstyled source.
  const styleKey = (node) => node.localName === "link" ? node.href : node.textContent;
  const existingStyles = new Map(Array.from(document.head.querySelectorAll('link[rel="stylesheet"],style'), (node) => [styleKey(node), node]));
  const styleLoads = [];
  source.sourceStyles.forEach((sourceStyle) => {
    const existing = existingStyles.get(styleKey(sourceStyle));
    if (existing) {
      if (existing.dataset.hltvMd3SpaHead === "true") transaction.headNodes.push(existing);
      return;
    }
    const node = document.importNode(sourceStyle, true);
    node.dataset.hltvMd3SpaHead = "true";
    if (node.localName === "link") styleLoads.push(new Promise((resolve, reject) => {
      node.addEventListener("load", resolve, { once: true });
      node.addEventListener("error", () => reject(new Error("A required page stylesheet could not load.")), { once: true });
    }));
    transaction.headNodes.push(node);
    transaction.addedHeadNodes.push(node);
    document.head.append(node);
  });
  document.title = source.title;
  beginStartupCover(destination.href);
  const ready = new Promise((resolve, reject) => {
    transaction.resolveReady = resolve;
    transaction.rejectReady = reject;
  });
  ready.catch(() => {
  });
  installParsedSourceAdapters();
  rebuildNavigationDestination();
  restoreNavigationView(options.view);
  const aborted = new Promise((_resolve, reject) => {
    transaction.controller.signal.addEventListener("abort", () => reject(transaction.controller.signal.reason), { once: true });
  });
  const renderTimeout = window.setTimeout(() => transaction.controller.abort(new Error("The theme could not finish preparing the page.")), 3e4);
  try {
    await Promise.race([Promise.all([ready, ...styleLoads]), aborted]);
  } finally {
    window.clearTimeout(renderTimeout);
  }
  if (navigationState.spaNavigation !== transaction) return false;
  if (transaction.useViewTransition) closeNavigationLoading();
  return true;
}
function removeActiveFrame() {
  navigationState.frame?.controller.abort();
  navigationState.frame = null;
  delete document.documentElement.dataset.hltvMd3Framed;
}
function retainLoginControls() {
  // Keep the very same listeners when returning from a live route. The old
  // match, media and timer nodes must not remain in the background.
  const slots = document.querySelectorAll("#overlay, #navBarContainerFull, .fixed-overlay-popup-content-con#loginpopup, .fixed-overlay-popup-content-con#forgotpopup");
  const controls = Array.from(slots).filter((node, _, all) => !all.some(other => other !== node && other.contains(node)));
  document.body.replaceChildren(...controls);
}
function commitRouteUrl(url, options, view) {
  const state = { ...window.history.state, hltvMd3Spa: true, hltvMd3Scroll: options.scroll || [0, 0], hltvMd3View: view };
  if (options.history !== "pop") window.history[options.history === "replace" ? "replaceState" : "pushState"](state, "", url);
  else if (nativeLocation.href !== url) window.history.replaceState(state, "", url);
}
async function renderRuntimeRoute(transaction, destination) {
  const root = document.documentElement;
  const options = transaction.options;
  transaction.phase = "frame";
  root.dataset.hltvMd3SpaPhase = "frame";
  if (!transaction.tab && !root.classList.contains("hltv-md3-route-loading")) showNavigationLoading();
  const isCurrent = () => navigationState.frame?.controller === transaction.controller;
  const request = (url, replace, tab) => {
    if (!isCurrent() || !canNavigateSameDocument(url)) return false;
    // The active child cannot see a pending tab request owned by this window.
    if (tab && url.href === navigationState.spaCommittedUrl) {
      if (navigationState.spaNavigation?.tab) cancelSameDocumentNavigation();
      return true;
    }
    void navigateSameDocument(url.href, { history: replace ? "replace" : "push", tab });
    return true;
  };
  const sync = doc => {
    if (!isCurrent() || navigationState.spaNavigation) return;
    if (!canNavigateSameDocument(new URL(doc.URL))) throw new Error("Unexpected frame location");
    pageHistory.replaceState(window.history.state, "", doc.URL);
    document.title = doc.title;
  };
  const fail = challengeUrl => {
    if (!isCurrent() || navigationState.spaNavigation) return;
    if (challengeUrl && canNavigateSameDocument(new URL(challengeUrl))) {
      nativeLocation.replace(challengeUrl);
      return;
    }
    void navigateSameDocument(navigationState.spaCommittedUrl, { history: "replace" });
  };
  const next = await prepareRouteFrame(destination, transaction.controller, request, sync, fail);
  if (navigationState.spaNavigation !== transaction) return false;
  if (next.needsDocument) {
    transaction.controller.abort();
    loadDestinationDocument(transaction, destination.href);
    return true;
  }
  const committed = new URL(next.doc.URL);
  if (!canNavigateSameDocument(committed)) throw new Error("Unexpected route destination");
  next.show();
  commitRouteUrl(committed.href, options, null);
  navigationState.spaPauseRegions();
  resourcesState.activePageScope.dispose();
  resourcesState.activePageScope = new PageResourceScope();
  resetPageBuilderState();
  removeActiveFrame();
  navigationState.frame = next;
  navigationState.spaCommittedUrl = committed.href;
  retainLoginControls();
  document.title = next.doc.title;
  root.dataset.hltvMd3Framed = "true";
  root.dataset.hltvMd3Page = next.doc.documentElement.dataset.hltvMd3Page;
  root.dataset.hltvMd3SpaCommits = String(Number(root.dataset.hltvMd3SpaCommits || 0) + 1);
  root.dataset.hltvMd3SpaPhase = "idle";
  delete root.dataset.hltvMd3NavigationTarget;
  navigationState.spaNavigation = null;
  closeNavigationLoading();
  if (transaction.tab) restoreTabPosition(next.frame.contentWindow, options.scroll, committed.href);
  else if (options.scroll) next.frame.contentWindow.scrollTo(...options.scroll);
  transaction.eventMotion?.(next.doc);
  transaction.eventMotion = null;
  next.frame.focus({ preventScroll: true });
  return true;
}
function panelRoute(from, url) {
  const statsPair = statsTabPair(from, url);
  const viewport = navigationState.frame?.frame.contentDocument?.defaultView || window;
  const eventPanel = eventPanelFor(from, url, viewport.document);
  const eventTabNavigation = !!eventPanel || isEventTabNavigation(from.href, url.href);
  const eventHeader = !navigationState.frame && eventPanel;
  const panel = statsPair && !navigationState.frame && !document.body.dataset.hltvMd3SpaSource &&
    document.querySelector(".md3ts-mounted > .md3ts-root");
  const swap = panel && canSwapStats(panel);
  return { statsPair, viewport, eventTabNavigation, eventHeader, panel, swap };
}
async function navigateSameDocument(value, options = {}) {
  const url = new URL(value, navigationState.spaCommittedUrl);
  if (!navigationState.spaRuntimeReady || !canNavigateSameDocument(url)) return false;
  const from = new URL(navigationState.spaCommittedUrl);
  const { statsPair, viewport, eventTabNavigation, eventHeader, panel, swap } = panelRoute(from, url);
  if (routeOwner() && !swap && !eventHeader) return requestParentRoute(url, options.history === "replace", options.tab);
  const pending = navigationState.spaNavigation;
  if (options.tab && pending?.tab && pending.url === url.href && ["frame", "fetch"].includes(pending.phase)) return true;
  if (navigationState.spaNavigation) cancelSameDocumentNavigation();
  if (options.history !== "pop") window.history.replaceState({ ...window.history.state, hltvMd3Scroll: [viewport.scrollX, viewport.scrollY], hltvMd3View: captureNavigationView() }, "", nativeLocation.href);
  const tab = options.tab || eventTabNavigation || swap || (statsPair && options.history === "pop");
  if (tab && !options.scroll) options.scroll = [viewport.scrollX, viewport.scrollY];
  const transaction = {
    id: ++navigationState.spaSequence,
    url: url.href,
    options,
    controller: new AbortController(),
    phase: "fetch",
    snapshot: null,
    headNodes: [],
    addedHeadNodes: [],
    startedAt: performance.now(),
    eventTabNavigation,
    eventMotion: eventTabNavigation ? beginEventTabMotion(viewport.document, url) : null,
    tab,
    // Replacing the shared event header through View Transitions snapshots the
    // page at different heights on overview and data tabs. A direct SPA commit
    // keeps the header steady and avoids a loading curtain.
    useViewTransition: false
  };
  navigationState.spaNavigation = transaction;
  showNavigationLoading(tab, viewport, tab && tabLoadingAnchor(viewport, url.href, options.tabLink));
  const htmlRoot = document.documentElement;
  htmlRoot.dataset.hltvMd3SpaPhase = "fetch";
  htmlRoot.dataset.hltvMd3NavigationTarget = url.href;
  const timeout = window.setTimeout(() => transaction.controller.abort(new Error("The page request timed out.")), 3e4);
  try {
    if (VM_SPA && !swap && !eventHeader && (tab || needsSiteRuntime(url))) return await renderRuntimeRoute(transaction, url);
    if (navigationState.challengeTab === url.href && navigationState.prefetchPausedUntil > Date.now()) {
      navigationState.challengeTab = null;
      loadDestinationDocument(transaction, url.href);
      return true;
    }
    const response = await requestNavigation(url.href, transaction.controller.signal);
    if (navigationState.spaNavigation !== transaction || transaction.controller.signal.aborted) return false;
    // A challenge needs a top-level browser navigation, even on a successful HTTP response.
    if (response.headers.get("cf-mitigated") === "challenge") {
      loadDestinationDocument(transaction, url.href);
      return true;
    }
    const destination = new URL(response.url || url.href);
    destination.hash = url.hash;
    if (!canNavigateSameDocument(destination)) throw new Error("The destination redirected outside supported HLTV pages.");
    const { html } = response;
    if (navigationState.spaNavigation !== transaction || transaction.controller.signal.aborted) return false;
    window.clearTimeout(timeout);
    const parsed = html === null ? null : new DOMParser().parseFromString(html, "text/html");
    if (parsed && isSecurityChallenge(parsed, destination.hostname)) {
      loadDestinationDocument(transaction, destination.href);
      return true;
    }
    if (!response.ok) {
      transaction.retryInDocument = transaction.eventTabNavigation && (response.status === 401 || response.status === 403);
      throw new Error("HLTV returned HTTP " + response.status + ".");
    }
    if (!parsed) throw new Error("HLTV returned an unsupported response.");
    const source = prepareNavigationSource(parsed, destination, swap || (eventHeader && destination.href === url.href));
    if (eventHeader) {
      let next;
      if (source && destination.href === url.href && eventHeader.isConnected) {
        navigationState.spaPageUrl = destination;
        try {
          next = buildEventPanel(eventHeader, source.body, destination);
        } finally {
          navigationState.spaPageUrl = null;
        }
      }
      if (next) {
        commitRouteUrl(destination.href, options, null);
        navigationState.spaCommittedUrl = destination.href;
        document.title = source.title;
        decoratePageFamily();
        next.dataset.hltvMd3Route = normalizeRoutePath(destination.pathname);
        startupState.startupNavigationTarget = startupPageKey(destination.href);
        commitStartupPageRender();
        navigationState.spaNavigation = null;
        htmlRoot.dataset.hltvMd3SpaPhase = "idle";
        htmlRoot.dataset.hltvMd3SpaCommits = String(Number(htmlRoot.dataset.hltvMd3SpaCommits || 0) + 1);
        delete htmlRoot.dataset.hltvMd3NavigationTarget;
        closeNavigationLoading();
        window.scrollTo({ left: options.scroll[0], top: options.scroll[1], behavior: "instant" });
        transaction.eventMotion?.(document);
        return true;
      }
      if (routeOwner()) {
        cancelSameDocumentNavigation();
        return requestParentRoute(destination, options.history === "replace", true);
      }
      if (VM_SPA) return await renderRuntimeRoute(transaction, destination);
    }
    if (swap) {
      const next = source?.body.querySelector(".colCon > .contentCol > .stats-section");
      const sidebar = source?.body.querySelector("#stats-sidebar");
      const old = panel.querySelector(":scope > .stats-section");
      const tools = panel.querySelector(":scope > .md3ts-tools > #stats-sidebar");
      if (!next || !sidebar || !old || !tools || !panel.isConnected || destination.pathname !== url.pathname) {
        if (routeOwner()) {
          cancelSameDocumentNavigation();
          return requestParentRoute(destination, options.history === "replace", true);
        }
        return await renderRuntimeRoute(transaction, destination);
      }
      // Reuse the same section observer as HLTV's in-place filter swaps.
      // No body, app bar, session, or startup gate is recreated.
      const hub = next.parentElement.querySelector(":scope > .event-hub");
      if (hub) next.prepend(hub);
      panel.querySelector(":scope > .event-hub")?.remove();
      document.title = source.title;
      commitRouteUrl(destination.href, options, null);
      navigationState.spaCommittedUrl = destination.href;
      panel.id = pageBuilderRootId(destination.pathname);
      panel.dataset.hltvMd3Route = normalizeRoutePath(destination.pathname);
      tools.replaceWith(sidebar);
      old.replaceWith(next);
      next.dispatchEvent(new CustomEvent("htmx:load", { bubbles: true, detail: { elt: next } }));
      sidebar.dispatchEvent(new CustomEvent("htmx:load", { bubbles: true, detail: { elt: sidebar } }));
      navigationState.spaNavigation = null;
      htmlRoot.dataset.hltvMd3SpaPhase = "idle";
      htmlRoot.dataset.hltvMd3SpaCommits = String(Number(htmlRoot.dataset.hltvMd3SpaCommits || 0) + 1);
      delete htmlRoot.dataset.hltvMd3NavigationTarget;
      closeNavigationLoading();
      queueMicrotask(() => restoreTabPosition(window, options.scroll, destination.href));
      return true;
    }
    if (!source) {
      if (VM_SPA) return await renderRuntimeRoute(transaction, destination);
      loadDestinationDocument(transaction, destination.href);
      return true;
    }
    const render = () => renderNavigationDestination(transaction, source, destination, options);
    if (transaction.useViewTransition) {
      let viewTransition = null;
      try {
        viewTransition = document.startViewTransition(render);
      } catch (error) {
        if (transaction.snapshot) throw error;
        transaction.useViewTransition = false;
        if (!transaction.eventTabNavigation) showNavigationLoading();
        await render();
      }
      if (viewTransition) {
        transaction.viewTransition = viewTransition;
        try {
          await viewTransition.updateCallbackDone;
        } catch (error) {
          if (transaction.snapshot) throw error;
          transaction.useViewTransition = false;
          if (!transaction.eventTabNavigation) showNavigationLoading();
          await render();
        }
      }
    } else await render();
    if (navigationState.spaNavigation !== transaction) return false;
    const snapshot = transaction.snapshot;
    const committed = navigationState.spaPageUrl.href;
    commitRouteUrl(committed, options, captureNavigationView());
    removeActiveFrame();
    snapshot.scope.dispose();
    snapshot.content.replaceChildren();
    transaction.snapshot = null;
    document.querySelectorAll('[data-hltv-md3-spa-head="true"]').forEach((node) => {
      if (!transaction.headNodes.includes(node)) node.remove();
    });
    navigationState.spaCommittedUrl = committed;
    navigationState.spaPageUrl = null;
    navigationState.spaNavigation = null;
    htmlRoot.dataset.hltvMd3SpaPhase = "idle";
    htmlRoot.dataset.hltvMd3SpaCommits = String(Number(htmlRoot.dataset.hltvMd3SpaCommits || 0) + 1);
    htmlRoot.dataset.hltvMd3SpaFetchMs = String(Math.round(transaction.renderStartedAt - transaction.startedAt));
    htmlRoot.dataset.hltvMd3SpaRenderMs = String(Math.round(performance.now() - transaction.renderStartedAt));
    navigationState.spaRefreshRegions();
    releaseStartupCover();
    closeNavigationLoading();
    const scroll = options.scroll || [0, 0];
    window.scrollTo(scroll[0], scroll[1]);
    transaction.eventMotion?.(document);
    if (syncSettingsRoute()) return true;
    if (destination.hash && !/^#tab-/.test(destination.hash)) document.getElementById(decodeURIComponent(destination.hash.slice(1)))?.scrollIntoView();
    const routeRoot = document.getElementById(pageBuilderRootId(normalizeRoutePath(location.pathname)));
    const target = !options.scroll && !destination.hash && routeRoot?.querySelector('[data-md3-initial-target="true"]');
    if (target) target.scrollIntoView({ block: "center", behavior: "instant" });
    const heading = target || routeRoot?.querySelector("h1") || routeRoot;
    if (heading) {
      heading.setAttribute("tabindex", "-1");
      heading.classList.add("md3-spa-route-focus");
      heading.focus({ preventScroll: true });
    }
    return true;
  } catch {
    if (navigationState.spaNavigation === transaction) navigationError(transaction);
    return false;
  } finally {
    window.clearTimeout(timeout);
  }
}
function installSameDocumentNavigation() {
  navigationState.spaRuntimeReady = true;
  document.documentElement.dataset.hltvMd3SpaDocument = spaDocumentId;
  notifyRouteOwner();
  document.documentElement.dataset.hltvMd3SpaPhase = "idle";
  // Only locally replaceable panels can consume a prefetched HTML response.
  let timer, candidate, busy = false;
  function cancelIntent() {
    window.clearTimeout(timer);
    candidate = null;
  }
  function schedule(event) {
    const link = event.target?.closest?.("a.md3-event-tab-link, a.md3so-nav-link");
    if (!link || candidate === link || link.target || link.hasAttribute("download") || event.pointerType === "touch") return;
    cancelIntent();
    candidate = link;
    timer = window.setTimeout(() => {
      candidate = null;
      const network = window.navigator.connection;
      if (!link.isConnected || busy || navigationState.spaNavigation || document.hidden || navigationState.prefetchPausedUntil > Date.now() ||
          network?.saveData || network?.effectiveType?.includes("2g") || link.matches('[aria-current="page"],[aria-selected="true"]')) return;
      const url = new URL(link.href, nativeLocation.href);
      const current = navigationState.spaCommittedUrl;
      if (!canNavigateSameDocument(url) || startupPageKey(url.href) === startupPageKey(current)) return;
      const { swap, eventHeader } = panelRoute(new URL(current), url);
      if (!swap && !eventHeader) return;
      busy = true;
      void prefetchTab(url).then(response => {
        // Never store the challenge response or navigate on hover. A subsequent
        // explicit click should go directly to the site's verification flow.
        const challenge = response.headers.get("cf-mitigated") === "challenge" ||
          (response.status === 403 && response.html && isSecurityChallenge(new DOMParser().parseFromString(response.html, "text/html"), url.hostname));
        if (challenge || response.status === 403 || response.status === 429) {
          navigationState.prefetchPausedUntil = Date.now() + 60000;
          navigationState.challengeTab = challenge ? url.href : null;
        }
      }).catch(() => {}).finally(() => { busy = false; });
    }, 140);
  }
  for (const type of ["pointerover", "focusin"]) document.addEventListener(type, schedule, { passive: true });
  for (const type of ["pointerout", "focusout"]) document.addEventListener(type, event => {
    if (candidate?.contains(event.target) && !candidate.contains(event.relatedTarget)) cancelIntent();
  }, { passive: true });
  document.addEventListener("click", cancelIntent, true);
  window.addEventListener("pagehide", () => {
    cancelIntent();
    navigationState.challengeTab = null;
    navigationState.prefetchPausedUntil = 0;
    clearPageDataCache();
  });
  window.history.replaceState({ ...window.history.state, hltvMd3Spa: true }, "", nativeLocation.href);
  window.history.scrollRestoration = "manual";
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.composedPath().find((node) => node instanceof HTMLAnchorElement && node.hasAttribute("href"));
    if (!link || link.closest("#overlay") || link.hasAttribute("download") || link.target && link.target !== "_self") return;
    const target = new URL(link.getAttribute("href"), navigationState.spaCommittedUrl);
    const tab = isTabLink(link);
    if (!canNavigateSameDocument(target) || (!tab && link.hasAttribute("data-hltv-md3-native-navigation") && !(VM_SPA && needsSiteRuntime(target)))) {
      if (routeOwner() && /^https?:$/.test(target.protocol)) link.target = "_top";
      return;
    }
    if (startupPageKey(target.href) === startupPageKey(navigationState.spaCommittedUrl)) {
      if (!target.hash) {
        event.preventDefault();
        if (navigationState.spaNavigation) cancelSameDocumentNavigation();
        else if (tab && routeOwner() && target.href === navigationState.spaCommittedUrl) requestParentRoute(target, false, true);
        if (new URL(navigationState.spaCommittedUrl).hash) {
          pageHistory.pushState(window.history.state, "", target.href);
          syncProfileNavigationHash("");
        }
        if (!tab) window.scrollTo(0, 0);
      } else if (target.hash !== new URL(navigationState.spaCommittedUrl).hash) {
        syncProfileNavigationHash(target.hash);
      }
      return;
    }
    // Leaving a running match also ends the site's document-scoped session.
    if (!VM_SPA && document.querySelector("#hltv-md3-match-scoreboard .md3md-native-scorebot")) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    void navigateSameDocument(target.href, { tab, tabLink: tab ? link : null });
  }, true);
  document.addEventListener("submit", (event) => {
    const form = event.target;
    // Native SSO forms may omit method and action. Their handlers own the redirect.
    if (form.closest("#hltv-md3-theme-settings, #overlay, .login-dialog, .forgot-password-dialog, .md3-account-page, .md3-account-panel")) return;
    if (event.defaultPrevented || !(form instanceof HTMLFormElement) || form.method.toLowerCase() !== "get" || form.target && form.target !== "_self") return;
    const target = new URL(form.getAttribute("action") || navigationState.spaCommittedUrl, navigationState.spaCommittedUrl);
    if (!canNavigateSameDocument(target) || form.querySelector('input[type="password"]')) return;
    const fields = new FormData(form, event.submitter);
    target.search = new URLSearchParams(Array.from(fields, ([key, value]) => [key, String(value)])).toString();
    event.preventDefault();
    event.stopImmediatePropagation();
    void navigateSameDocument(target.href);
  }, true);
  window.addEventListener("popstate", (event) => {
    if (navigationState.spaNavigation) {
      // Never overwrite the history entry we just reached while cancelling the old one.
      navigationState.spaNavigation.traversing = true;
      cancelSameDocumentNavigation();
    }
    if (startupPageKey(nativeLocation.href) === startupPageKey(navigationState.spaCommittedUrl)) {
      navigationState.spaCommittedUrl = nativeLocation.href;
      if (!syncSettingsRoute()) syncProfileNavigationHash(nativeLocation.hash);
      return;
    }
    void navigateSameDocument(nativeLocation.href, { history: "pop", scroll: event.state?.hltvMd3Scroll || [0, 0], view: event.state?.hltvMd3View });
  });
  window.addEventListener("hashchange", (event) => {
    if (navigationState.spaNavigation) return;
    navigationState.spaCommittedUrl = nativeLocation.href;
    if (!syncSettingsRoute() && !event.oldURL.endsWith("#hltv-md3-settings")) syncProfileNavigationHash(nativeLocation.hash);
  });
  syncSettingsRoute();
}
function syncProfileNavigationHash(hash) {
  const sourceTab = document.querySelector('.tab[data-content-id="' + CSS.escape(hash.replace(/^#tab-/, "") || "infoBox") + '"]');
  const index = sourceTab ? Array.from(sourceTab.parentElement.querySelectorAll(".tab[data-content-id]")).indexOf(sourceTab) : -1;
  const button = index >= 0 ? document.querySelectorAll('.md3p-tabs [role="tab"]')[index] : null;
  if (!button || button.getAttribute("aria-selected") === "true") return;
  navigationState.spaSyncingHash = true;
  try {
    button.click();
  } finally {
    navigationState.spaSyncingHash = false;
  }
}
export {
  applyBodyAttributes,
  buildEventOverviewSummary,
  buildEventTabContext,
  buildEventTabNavigation,
  canNavigateSameDocument,
  cancelSameDocumentNavigation,
  captureNavigationView,
  capturePageBuilderState,
  closeNavigationLoading,
  eventTabRouteId,
  installEventNavigationStyles,
  installParsedSourceAdapters,
  installSameDocumentNavigation,
  isEventTabNavigation,
  location,
  nativeLocation,
  navigateSameDocument,
  navigationError,
  navigationState,
  pageHistory,
  prepareNavigationSource,
  rebuildNavigationDestination,
  renderNavigationDestination,
  resetPageBuilderState,
  restoreNavigationTransaction,
  restoreNavigationView,
  restorePageBuilderState,
  showNavigationLoading,
  spaDocumentId,
  styleEventNavigation,
  syncProfileNavigationHash
};
