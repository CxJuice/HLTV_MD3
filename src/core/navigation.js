import { showLoadFailure } from "./load-failure.js";
import { isSecurityChallenge } from "./security-challenge.js";
import { pageBuilderRootId, normalizeRoutePath } from "./routes.js";
import { navigationState, nativeLocation, pageHistory, spaDocumentId } from "./navigation-state.js";
import { needsSiteRuntime, canNavigateSameDocument, eventTabRouteId, isEventTabNavigation } from "./navigation-routes.js";
import { showNavigationLoading as showLoading, closeNavigationLoading } from "./navigation-loading.js";
import { capturePageBuilderState, restorePageBuilderState, resetPageBuilderState } from "./page-snapshot.js";
import { captureNavigationView, restoreNavigationView } from "../components/hltv/matches/history-view.js";
import { applyBodyAttributes, prepareNavigationSource } from "./navigation-source.js";
import { installParsedSourceAdapters, syncProfileNavigationHash } from "./parsed-controls.js";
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
import { clearPageDataCache, prefetchTab, requestNavigation } from "./data-client.js";
import { notifyRouteOwner, prepareRouteFrame, requestParentRoute, routeOwner } from "./route-frame.js";
import { isTabLink, tabLoadingAnchor, statsTabPair, canSwapStats, restoreTabPosition, beginEventTabMotion } from "./tab-routing.js";

export {
  buildEventOverviewSummary, buildEventTabContext, buildEventTabNavigation,
  installEventNavigationStyles, styleEventNavigation
} from "../components/hltv/event-detail/event-navigation.js";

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

function showNavigationLoading(tab = false, view = window, anchor = null) {
  showLoading(tab, view, anchor, cancelSameDocumentNavigation);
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
      // HLTV registers newly swapped charts on afterSwap, not on load.
      if (next.querySelector("[data-chartjs-config]")) {
        next.dispatchEvent(new CustomEvent("htmx:afterSwap", { bubbles: true, detail: { elt: next, target: next } }));
      }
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

export {
  applyBodyAttributes,
  canNavigateSameDocument,
  cancelSameDocumentNavigation,
  captureNavigationView,
  capturePageBuilderState,
  closeNavigationLoading,
  eventTabRouteId,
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
  syncProfileNavigationHash
};
