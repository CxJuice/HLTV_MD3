import { bilingual } from "./language.js";
import { showLoadFailure } from "./load-failure.js";
import { location, navigationState } from "./navigation.js";
import { applyThemeColors } from './theme.js';
import { prepareBettingPage } from './betting-settings.js';
import { applyStreamVisibility } from './stream-settings.js';
import { configureBrowserTranslation, protectInterface } from './browser-translation.js';

import { PAGE_ROOT_IDS } from "./page-state.js";
import { normalizeRoutePath, pageBuilderRootId, statsTabPath } from "./routes.js";
const startupState = {};
const STARTUP_COVER_ID = "hltv-md3-startup-cover";
const STARTUP_COVER_STYLE_ID = "hltv-md3-startup-cover-style";
startupState.startupCoverObserver = null;
startupState.startupCoverTimeout = 0;
startupState.startupCoverReleaseFrame = 0;
startupState.startupRouteGuardObserver = null;
startupState.startupCoverFallbackElapsed = false;
startupState.startupCoverGeneration = 0;
startupState.startupNavigationTarget = "";
startupState.startupInstallComplete = false;
startupState.startupPageBuildPending = false;
startupState.startupPaintSignature = "";
startupState.startupStablePaints = 0;
startupState.startupComponentRoot = null;
startupState.startupComponentWait = null;
function startupPageKey(value = location.href) {
  const url = new URL(value, location.href);
  return url.origin + url.pathname + url.search;
}
function installStartupCover() {
  const root = document.documentElement;
  if (!root) return false;
  applyStreamVisibility();
  root.removeAttribute("data-hltv-md3-native");
  root.dataset.hltvMd3SurfaceState = "building";
  document.getElementById("hltv-md3-prepaint-error")?.remove();
  root.dataset.hltvMd3Boot = "";
  root.dataset.hltvMd3NavigationTarget = startupState.startupNavigationTarget;
  root.dataset.hltvMd3StartupPhase = "building";
  applyThemeColors();
  if (!document.getElementById(STARTUP_COVER_STYLE_ID)) {
    const startupCoverStyles = `
        html[data-hltv-md3-boot] {
          --hltv-md3-boot-surface: #f8f8ff;
          --hltv-md3-boot-on-surface: #191b23;
          background: var(--md-sys-color-surface, var(--hltv-md3-boot-surface)) !important;
        }
        html[data-hltv-md3-boot][data-hltv-md3-theme='dark'] {
          --hltv-md3-boot-surface: #111319;
          --hltv-md3-boot-on-surface: #e2e2eb;
        }
        html[data-hltv-md3-boot] body {
          background: var(--md-sys-color-surface, var(--hltv-md3-boot-surface)) !important;
          opacity: 1 !important;
          transition: none !important;
        }
        html[data-hltv-md3-boot] :is(.bgPadding, .widthControl) { background-image: none !important; }
        html[data-hltv-md3-boot] :is(.bg-sidebar, .bg-enabler-child) { display: none !important; }
        html.hltv-md3-startup-pending body {
          pointer-events: none !important;
        }
        #${STARTUP_COVER_ID} {
          position: fixed !important; inset: 0 !important; z-index: 2147483647 !important;
          display: none !important; margin: 0 !important; border: 0 !important;
          opacity: 1 !important; visibility: visible !important; pointer-events: auto !important;
          place-content: center; justify-items: center; gap: 14px;
          background: var(--md-sys-color-surface, var(--hltv-md3-boot-surface)) !important;
          color: var(--md-sys-color-on-surface, var(--hltv-md3-boot-on-surface));
          font: 500 14px/1.4 system-ui, sans-serif;
        }
        html.hltv-md3-startup-pending > #${STARTUP_COVER_ID} { display: grid !important; }
        #${STARTUP_COVER_ID} .hltv-md3-startup-spinner {
          width: 30px; height: 30px; box-sizing: border-box;
          border: 3px solid var(--md-sys-color-outline-variant); border-top-color: var(--md-sys-color-primary);
          border-radius: 50%; animation: hltv-md3-startup-spin .8s linear infinite;
        }
        @keyframes hltv-md3-startup-spin { to { transform: rotate(360deg); } }
        @media (prefers-reduced-motion: reduce) {
          #${STARTUP_COVER_ID} .hltv-md3-startup-spinner { animation-duration: 2s; }
        }
        #${STARTUP_COVER_ID} button {
          min-height: 44px; padding: 0 20px; border: 1px solid #c6c6d2;
          border-radius: var(--md-sys-shape-corner-full, 999px); background: #e0e3fa; color: #191b23;
          font: inherit; cursor: pointer;
        }
      `;
    const style = document.createElement("style");
    style.id = STARTUP_COVER_STYLE_ID;
    style.textContent = startupCoverStyles;
    root.appendChild(style);
  }
  const previousCover = document.getElementById(STARTUP_COVER_ID);
  if (previousCover?.querySelector(".md3-load-error")) previousCover.remove();
  if (!document.getElementById(STARTUP_COVER_ID)) {
    const cover = document.createElement("div");
    cover.id = STARTUP_COVER_ID;
    protectInterface(cover);
    cover.setAttribute("role", "status");
    cover.setAttribute("aria-live", "polite");
    const spinner = document.createElement("span");
    spinner.className = "hltv-md3-startup-spinner";
    spinner.setAttribute("aria-hidden", "true");
    const label = document.createElement("span");
    label.textContent = bilingual("Loading HLTV…", "正在加载 HLTV…");
    cover.append(spinner, label);
    root.appendChild(cover);
  }
  document.getElementById(STARTUP_COVER_ID)?.removeAttribute("aria-hidden");
  root.dataset.hltvMd3LoaderMounted = "true";
  root.classList.add("hltv-md3-startup-pending");
  return true;
}
function releaseStartupCover() {
  if (!routeRootIsReadyForStartupCover()) return;
  if (navigationState.spaNavigation?.phase === "render") {
    if (navigationState.spaNavigation.useViewTransition) {
      startupState.startupNavigationTarget = startupPageKey();
      document.documentElement.classList.remove("hltv-md3-startup-pending");
      document.documentElement.dataset.hltvMd3StartupPhase = "ready";
      document.documentElement.dataset.hltvMd3SurfaceState = "ready";
      document.getElementById(STARTUP_COVER_ID)?.setAttribute("aria-hidden", "true");
      if (startupState.startupCoverTimeout) window.clearTimeout(startupState.startupCoverTimeout);
      if (startupState.startupCoverReleaseFrame) window.cancelAnimationFrame(startupState.startupCoverReleaseFrame);
      startupState.startupCoverTimeout = 0;
      startupState.startupCoverReleaseFrame = 0;
      startupState.startupCoverObserver?.disconnect();
      startupState.startupCoverObserver = null;
      navigationState.spaNavigation.resolveReady?.();
      return;
    }
    navigationState.spaNavigation.resolveReady?.();
  }
  startupState.startupNavigationTarget = startupPageKey();
  if (document.documentElement) {
    delete document.documentElement.dataset.hltvMd3NavigationTarget;
    document.documentElement.dataset.hltvMd3StartupPhase = "ready";
    document.documentElement.dataset.hltvMd3SurfaceState = "ready";
    document.documentElement.dataset.hltvMd3StartupReleasedAt = String(Math.round(performance.now()));
  }
  document.documentElement?.classList.remove("hltv-md3-startup-pending");
  document.getElementById(STARTUP_COVER_ID)?.setAttribute("aria-hidden", "true");
  if (startupState.startupCoverTimeout) window.clearTimeout(startupState.startupCoverTimeout);
  if (startupState.startupCoverReleaseFrame) window.cancelAnimationFrame(startupState.startupCoverReleaseFrame);
  startupState.startupCoverTimeout = 0;
  startupState.startupCoverReleaseFrame = 0;
  startupState.startupCoverObserver?.disconnect();
  startupState.startupCoverObserver = null;
}
function failSafeStartupCover() {
  if (document.documentElement?.dataset.hltvMd3SurfaceState === "error") return;
  if (navigationState.spaNavigation?.phase === "render") {
    navigationState.spaNavigation.rejectReady?.(new Error("The theme could not prepare this page."));
    return;
  }
  startupState.startupCoverFallbackElapsed = true;
  const cover = document.getElementById(STARTUP_COVER_ID);
  if (!cover) return;
  document.documentElement.dataset.hltvMd3SurfaceState = "error";
  document.documentElement.dataset.hltvMd3StartupPhase = "error";
  showLoadFailure(cover, { destination: location.href, retry: () => location.reload() });
}
function markThemeUiRoots() {
  const ids = [
    ...PAGE_ROOT_IDS,
    "hltv-md3-appbar",
    "hltv-md3-navigation-bar",
    "hltv-md3-streams-root",
    "hltv-md3-footer-root",
    "hltv-md3-back-to-top"
  ];
  for (const id of ids) {
    const element = document.getElementById(id);
    if (!element) continue;
    if (!PAGE_ROOT_IDS.includes(id)) protectInterface(element);
    if (element.dataset.hltvMd3Ui !== "true") element.dataset.hltvMd3Ui = "true";
  }
}
function startupRouteIsMounted() {
  if (!document.documentElement || !document.body) return false;
  if (startupPageKey() !== startupState.startupNavigationTarget) return false;
  const route = normalizeRoutePath(location.pathname);
  const root = document.getElementById(pageBuilderRootId(route));
  return root?.dataset.hltvMd3Route === route && root.dataset.hltvMd3RenderKey === startupPageKey() && root.dataset.hltvMd3Ui === "true";
}
function routeRootIsReadyForStartupCover() {
  return startupState.startupInstallComplete && !startupState.startupPageBuildPending && startupRouteIsMounted() && Boolean(document.getElementById("hltv-md3-styles") && document.getElementById("hltv-md3-appbar"));
}
function startupViewportElements(root) {
  const viewportHeight = window.innerHeight;
  const visible = [];
  const collect = (element) => {
    if (!element) return;
    const rect = element.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0 && rect.top < viewportHeight && rect.bottom > 0) visible.push({ element, rect });
  };
  collect(document.getElementById("hltv-md3-appbar"));
  collect(root);
  for (const child of root.children) {
    if (visible.length === 24) return visible;
    collect(child);
  }
  for (const child of root.querySelectorAll('h1, h2, [class*="card"], table')) {
    if (visible.length === 24) break;
    if (child.parentElement !== root) collect(child);
  }
  return visible;
}
function commitStartupPageRender() {
  markThemeUiRoots();
  const route = normalizeRoutePath(location.pathname);
  const root = document.getElementById(pageBuilderRootId(route));
  if (root?.dataset.hltvMd3Route !== route) return;
  if (route === "/forums/search" && new URLSearchParams(location.search).get("forum") === "betting") root.translate = false;
  prepareBettingPage(root, route);
  configureBrowserTranslation(root);
  root.dataset.hltvMd3RenderKey = startupPageKey();
  startupState.startupPaintSignature = "";
  startupState.startupStablePaints = 0;
  startupState.startupComponentRoot = null;
  startupState.startupComponentWait = null;
  if (navigationState.spaNavigation?.phase === "render") {
    releaseStartupCover();
    return;
  }
  scheduleStartupCoverRelease();
}
function waitForStartupComponents(root, generation) {
  if (startupState.startupComponentWait) return;
  const pending = [];
  const eventOverview = root.id === "hltv-md3-event-detail-root";
  const height = window.innerHeight;
  for (const region of [document.getElementById("hltv-md3-appbar"), root]) {
    if (!region) continue;
    for (const element of region.querySelectorAll('[data-md3-component]')) {
      if (!element.localName.startsWith("md-")) continue;
      // Event controls are built together from static markup. Their Lit
      // updates can settle before the first frame, without forcing layout.
      if (eventOverview) {
        if (element.updateComplete) pending.push(element.updateComplete);
        continue;
      }
      // Measuring a control inside an offscreen card defeats content-visibility.
      const card = element.closest(".md3m-match-card");
      if (card && card.getBoundingClientRect().top >= height) continue;
      const rect = element.getBoundingClientRect();
      if (rect.width && rect.height && rect.top < height && rect.bottom > 0 && element.updateComplete) {
        pending.push(element.updateComplete);
      }
    }
  }
  // The event embeds also load fonts for hidden HLTV widgets. Use the
  // visible layout stability check below instead of waiting for those.
  if (!eventOverview && document.fonts?.status === "loading") pending.push(document.fonts.ready);
  const wait = Promise.allSettled(pending);
  startupState.startupComponentWait = wait;
  wait.then(() => {
    if (startupState.startupComponentWait !== wait || generation !== startupState.startupCoverGeneration) return;
    startupState.startupComponentWait = null;
    startupState.startupComponentRoot = root;
    scheduleStartupCoverRelease();
  });
}
function scheduleStartupCoverRelease() {
  if (startupState.startupCoverFallbackElapsed || startupState.startupCoverReleaseFrame || !document.documentElement?.classList.contains("hltv-md3-startup-pending") || !routeRootIsReadyForStartupCover()) return;
  const generation = startupState.startupCoverGeneration;
  const root = document.getElementById("hltv-md3-theme-settings") || document.getElementById(pageBuilderRootId(normalizeRoutePath(location.pathname)));
  if (startupState.startupComponentWait) return;
  if (root?.id === "hltv-md3-event-detail-root" && startupState.startupComponentRoot !== root) {
    waitForStartupComponents(root, generation);
    return;
  }
  startupState.startupCoverReleaseFrame = window.requestAnimationFrame(() => {
    startupState.startupCoverReleaseFrame = 0;
    if (generation !== startupState.startupCoverGeneration || !routeRootIsReadyForStartupCover()) return;
    // Let the custom elements finish their initial microtasks before measuring.
    if (startupState.startupComponentRoot !== root) {
      waitForStartupComponents(root, generation);
      return;
    }
    document.documentElement.dataset.hltvMd3StartupPhase = "painting";
    const elements = startupViewportElements(root);
    const signature = elements.map(({ rect }) => {
      return [rect.x, rect.y, rect.width, rect.height].map((value) => Math.round(value * 2)).join(",");
    }).join("|");
    if (!elements.some(item => item.element === root) || !getComputedStyle(document.documentElement).getPropertyValue("--md-sys-color-surface").trim()) {
      startupState.startupStablePaints = 0;
    } else {
      startupState.startupStablePaints = signature === startupState.startupPaintSignature ? startupState.startupStablePaints + 1 : 0;
    }
    startupState.startupPaintSignature = signature;
    if (startupState.startupStablePaints >= 2) releaseStartupCover();
    else scheduleStartupCoverRelease();
  });
}
function installStartupRouteGuard() {
  if (startupState.startupRouteGuardObserver || !document.documentElement) return;
  startupState.startupRouteGuardObserver = new MutationObserver(() => {
    if (startupState.startupCoverFallbackElapsed || navigationState.spaNavigation || navigationState.frame ||
        document.documentElement.dataset.hltvMd3SurfaceState === "error") return;
    markThemeUiRoots();
    // HLTV owns statistics filters. Its history update can arrive after the section
    // swap, with no MD3 navigation and no new page root to release a second cover.
    const stats = /^\/stats(?:\/|$)/.test(location.pathname) ? document.querySelector(".md3ts-mounted > .md3ts-root") : null;
    const route = normalizeRoutePath(location.pathname);
    // Adding or removing a player swaps the comparison in place and also
    // changes the path. Only accept that transition within the mounted view.
    if (stats?.dataset.hltvMd3RenderKey && stats.dataset.hltvMd3RenderKey !== startupPageKey() &&
        (stats.dataset.hltvMd3Route === route ||
         (statsTabPath(route) === "/stats/players/compare" && statsTabPath(stats.dataset.hltvMd3Route) === "/stats/players/compare" &&
          stats.querySelector(":scope > .stats-player-compare")))) {
      if (stats.dataset.hltvMd3Route !== route) stats.dataset.hltvMd3Route = route;
      navigationState.spaCommittedUrl = location.href;
      startupState.startupNavigationTarget = startupPageKey();
      commitStartupPageRender();
    }
    const routeMounted = startupRouteIsMounted();
    const coverVisible = document.documentElement.classList.contains("hltv-md3-startup-pending");
    if (!routeMounted && !coverVisible) beginStartupCover();
    else if (coverVisible) scheduleStartupCoverRelease();
  });
  startupState.startupRouteGuardObserver.observe(document.documentElement, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-hltv-md3-route"]
  });
}
function beginStartupCover(destination = location.href) {
  startupState.startupNavigationTarget = startupPageKey(destination);
  startupState.startupCoverGeneration += 1;
  startupState.startupPaintSignature = "";
  startupState.startupStablePaints = 0;
  startupState.startupComponentRoot = null;
  startupState.startupComponentWait = null;
  startupState.startupCoverFallbackElapsed = false;
  if (startupState.startupCoverReleaseFrame) window.cancelAnimationFrame(startupState.startupCoverReleaseFrame);
  startupState.startupCoverReleaseFrame = 0;
  startupState.startupCoverObserver?.disconnect();
  startupState.startupCoverObserver = null;
  if (!installStartupCover()) {
    startupState.startupCoverObserver = new MutationObserver(() => {
      if (installStartupCover()) {
        startupState.startupCoverObserver?.disconnect();
        startupState.startupCoverObserver = null;
      }
    });
    startupState.startupCoverObserver.observe(document, { childList: true, subtree: true });
  }
  if (startupState.startupCoverTimeout) window.clearTimeout(startupState.startupCoverTimeout);
  startupState.startupCoverTimeout = window.setTimeout(failSafeStartupCover, 3e4);
}
export {
  STARTUP_COVER_ID,
  STARTUP_COVER_STYLE_ID,
  beginStartupCover,
  commitStartupPageRender,
  failSafeStartupCover,
  installStartupCover,
  installStartupRouteGuard,
  markThemeUiRoots,
  releaseStartupCover,
  routeRootIsReadyForStartupCover,
  scheduleStartupCoverRelease,
  startupPageKey,
  startupRouteIsMounted,
  startupState,
  startupViewportElements,
  waitForStartupComponents
};
