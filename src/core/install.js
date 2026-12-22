import { bilingual } from './language.js';
import { installLogin, syncLoginOverlay } from "../components/app/login.js";
import { SCRIPT_VERSION } from "./config.js";
import { STYLE_ID, styles, installThemeButton, applyTheme, currentTheme, toggleTheme } from "./theme.js";
import { installUserscriptStyle } from "./styles.js";
import { decorateColumns, decoratePageFamily, decorateNavigation, decorateEventNavigation } from "../layout/shell.js";
import { installStructuralStyles } from "../layout/structural.js";
import { installHomeMediaStyles } from "../layout/home-media.js";
import { installMd3ComponentStyles } from "../components/styles/sitewide.js";
import { installMd3Navigation } from "../components/app/navigation.js";
import { installStartupRouteGuard, startupState, scheduleStartupCoverRelease, markThemeUiRoots } from "./startup.js";
import { rebuildCurrentPage, hasCurrentPageRoot } from "./router.js";
import { installBackToTop } from "../components/app/back-to-top.js";
import { rebuildFooter } from "../components/app/footer.js";
import { installDisclosurePersistence } from "../components/state/disclosures.js";
import { PAGE_ROOT_IDS } from "./page-state.js";
import { navigationState, location, installSameDocumentNavigation } from "./navigation.js";
import { normalizeRoutePath, pageBuilderRootId, isEventMatchesRoute } from "./routes.js";
import { queueGenericPageRefresh } from "../pages/generic.js";
import { queuePlayerAwardsRefresh } from "../pages/player-awards.js";
import { rebuildFantasyPage } from "../pages/fantasy.js";
import { rebuildStreamsSection } from "../pages/streams.js";
import { openThemeSettings } from '../components/app/theme-settings.js';
import { installLocalization } from './localization.js';
import localizationStyles from '../styles/localization.css';
function install() {
  if (!document.documentElement) return;
  document.documentElement.setAttribute("data-hltv-md3", "");
  document.documentElement.dataset.hltvMd3Version = SCRIPT_VERSION;
  if (!document.getElementById(STYLE_ID)) {
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = styles + '\n' + localizationStyles;
    installUserscriptStyle(style);
  }
  decorateColumns();
  decoratePageFamily();
  decorateNavigation();
  installThemeButton();
  installStructuralStyles();
  installHomeMediaStyles();
  installMd3ComponentStyles();
  installMd3Navigation();
  installStartupRouteGuard();
  rebuildCurrentPage();
  decorateEventNavigation();
  installBackToTop();
  applyTheme();
  rebuildFooter();
  installDisclosurePersistence();
  installLocalization();
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)");
  const syncSystemTheme = () => {
    if (currentTheme() === "system") applyTheme();
  };
  if (typeof systemTheme.addEventListener === "function") systemTheme.addEventListener("change", syncSystemTheme);
  else if (typeof systemTheme.addListener === "function") systemTheme.addListener(syncSystemTheme);
  if (window === window.top && typeof GM_registerMenuCommand === "function") {
    try {
      const activeCommand = (selector, fallback) => () => {
        const frame = navigationState.frame?.frame;
        if (frame) frame.contentDocument?.querySelector(selector)?.click();
        else fallback();
      };
      GM_registerMenuCommand(bilingual("Toggle HLTV light / dark theme", "切换 HLTV 深色 / 浅色主题"), activeCommand("#hltv-md3-theme-toggle", toggleTheme));
      GM_registerMenuCommand(bilingual('HLTV plugin settings', 'HLTV 插件设置'), activeCommand(".md3-plugin-settings", openThemeSettings));
    } catch (_) {
    }
  }
  let refreshPending = false;
  let columnsPending = false;
  let navigationPending = false;
  let eventNavigationPending = false;
  let fantasyPending = false;
  let streamsPending = false;
  let footerPending = false;
  let pageBuildTimer = 0;
  const generatedRoots = [
    ...PAGE_ROOT_IDS.map((id) => "#" + id),
    "#hltv-md3-appbar",
    "#hltv-md3-theme-settings",
    "#hltv-md3-navigation-bar",
    "#hltv-md3-back-to-top",
    "#hltv-md3-streams-root",
    "#hltv-md3-footer-root",
    '.md3-score-card[data-hltv-md3-match="true"]'
  ].join(",");
  const dynamicMarkerSelector = ".gallerypicture, .pictureButtonHolder, .picture, .streams-section, .fantasy, .fantasy-frontpage, .colCon, #navBarContainerFull, #navBarSmartphone, .event-hub-bottom, footer";
  const dynamicDecorationMarkerSelector = ".streams-section, .fantasy, .fantasy-frontpage, #navBarContainerFull, #navBarSmartphone, .event-hub-bottom, footer";
  const queuePageBuild = () => {
    if (pageBuildTimer) return;
    startupState.startupPageBuildPending = true;
    startupState.startupPaintSignature = "";
    startupState.startupStablePaints = 0;
    pageBuildTimer = window.setTimeout(() => {
      pageBuildTimer = 0;
      try {
        if (navigationState.spaNavigation) return;
        rebuildCurrentPage();
      } finally {
        startupState.startupPageBuildPending = false;
        scheduleStartupCoverRelease();
      }
    }, 32);
  };
  let observedRegions = /* @__PURE__ */ new WeakSet();
  const observeRegion = (region) => {
    if (!(region instanceof Element) || observedRegions.has(region)) return;
    observedRegions.add(region);
    observer.observe(region, { childList: true, subtree: true });
  };
  const observeDynamicRegions = (scope) => {
    const find = (selector) => {
      const matches = [];
      if (scope instanceof Element && scope.matches(selector)) matches.push(scope);
      matches.push(...scope.querySelectorAll(selector));
      return matches;
    };
    const pageRegion = find(".widthControl")[0] || find(".bgPadding")[0];
    if (pageRegion) observeRegion(pageRegion);
    find("#navBarContainerFull, #navBarSmartphone, footer, #overlay").forEach(observeRegion);
  };
  const observer = new MutationObserver((records) => {
    if (navigationState.spaNavigation) return;
    const overlay = document.getElementById("overlay");
    if (records.some(record => record.target === document.body || overlay?.contains(record.target))) {
      syncLoginOverlay();
    }
    const route = normalizeRoutePath(location.pathname);
    const currentPageRoot = document.getElementById(pageBuilderRootId(route));
    const hasCurrentPageRootForRoute = currentPageRoot?.dataset.hltvMd3Route === route;
    const needsPageBuildScan = !hasCurrentPageRootForRoute || currentPageRoot.id === "hltv-md3-generic-root" || currentPageRoot.id === "hltv-md3-awards-root";
    const markerSelector = needsPageBuildScan ? dynamicMarkerSelector : dynamicDecorationMarkerSelector;
    let pageBuildCandidate = false;
    for (const record of records) {
      if (!record.addedNodes.length) continue;
      if (record.target === document.body) {
        for (const node of record.addedNodes) {
          if (node instanceof Element) observeDynamicRegions(node);
        }
      }
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (!target || target.closest(generatedRoots)) continue;
      if (hasCurrentPageRootForRoute && (route === "/matches" || isEventMatchesRoute(route)) && target.closest(".match-wrapper")) continue;
      if (hasCurrentPageRootForRoute && route === "/live" && target.closest(".md3l-engine-source")) continue;
      if (target.matches(".streams-section") || target.closest(".streams-section")) streamsPending = true;
      let containsColumns = false;
      let includesSourceContent = false;
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) {
          const parent = node.parentElement;
          if (parent && !parent.closest(generatedRoots)) {
            includesSourceContent = true;
            if (route === "/fantasy" && parent.closest(".fantasy")) fantasyPending = true;
          }
          continue;
        }
        if (route.startsWith("/gallery/view/") && node.matches(".gallerypictureoverlay")) {
          pageBuildCandidate = true;
        }
        if (node.matches(generatedRoots) || node.closest(generatedRoots)) continue;
        if (route === "/fantasy" && node.closest(".fantasy")) fantasyPending = true;
        includesSourceContent = true;
        const inspectMarker = (marker) => {
          if (route.startsWith("/gallery/view/") && marker.matches(".gallerypicture, .pictureButtonHolder, .picture")) pageBuildCandidate = true;
          if (marker.matches(".streams-section")) streamsPending = true;
          if (route === "/fantasy" && marker.matches(".fantasy, .fantasy-frontpage")) fantasyPending = true;
          if (marker.matches(".colCon")) {
            columnsPending = true;
            containsColumns = true;
          }
          if (marker.matches("#navBarContainerFull, #navBarSmartphone")) navigationPending = true;
          if (marker.matches(".event-hub-bottom")) eventNavigationPending = true;
          if (!document.getElementById("hltv-md3-footer-root") && marker.matches("footer")) footerPending = true;
        };
        if (route.startsWith("/gallery/view/") && !pageBuildCandidate && node.querySelector(".gallerypicture, .pictureButtonHolder, .picture")) pageBuildCandidate = true;
        if (node.matches(markerSelector)) inspectMarker(node);
        for (const marker of node.querySelectorAll(markerSelector)) inspectMarker(marker);
      }
      if (needsPageBuildScan && includesSourceContent && (target.closest(".colCon") || containsColumns)) pageBuildCandidate = true;
    }
    if (pageBuildCandidate) {
      const currentRoot = document.getElementById(pageBuilderRootId(route));
      if (currentRoot?.id === "hltv-md3-generic-root" && currentRoot.dataset.hltvMd3Route === route) queueGenericPageRefresh(route);
      else if (currentRoot?.id === "hltv-md3-awards-root" && currentRoot.dataset.hltvMd3Route === route) queuePlayerAwardsRefresh(route);
      else if (!hasCurrentPageRoot()) queuePageBuild();
    }
    if (refreshPending || !columnsPending && !navigationPending && !eventNavigationPending && !fantasyPending && !streamsPending && !footerPending) return;
    refreshPending = true;
    requestAnimationFrame(() => {
      refreshPending = false;
      if (navigationState.spaNavigation) return;
      if (columnsPending) {
        decorateColumns();
        decoratePageFamily();
        columnsPending = false;
      }
      if (navigationPending) {
        decorateNavigation();
        installThemeButton();
        applyTheme();
        navigationPending = false;
      }
      if (eventNavigationPending) {
        decorateEventNavigation();
        eventNavigationPending = false;
      }
      if (fantasyPending) {
        fantasyPending = false;
        if (normalizeRoutePath(location.pathname) === "/fantasy") {
          if (hasCurrentPageRoot()) rebuildFantasyPage(true);
          else rebuildCurrentPage();
        }
      }
      if (footerPending) {
        footerPending = false;
        rebuildFooter();
      }
      if (streamsPending) {
        streamsPending = false;
        rebuildStreamsSection();
      }
    });
  });
  navigationState.spaPauseRegions = () => {
    observer.disconnect();
    if (pageBuildTimer) window.clearTimeout(pageBuildTimer);
    pageBuildTimer = 0;
    startupState.startupPageBuildPending = false;
    columnsPending = navigationPending = eventNavigationPending = fantasyPending = streamsPending = footerPending = false;
  };
  navigationState.spaRefreshRegions = () => {
    observedRegions = /* @__PURE__ */ new WeakSet();
    observer.observe(document.body, { childList: true });
    observeDynamicRegions(document);
    syncLoginOverlay();
  };
  navigationState.spaRefreshRegions();
  installLogin();
  installSameDocumentNavigation();
  markThemeUiRoots();
  startupState.startupInstallComplete = true;
  scheduleStartupCoverRelease();
}
export {
  install
};
