import { VM_SPA } from "./config.js";
import { isSecurityChallenge } from "./security-challenge.js";

// A live session needs its own HLTV scripts, window, sockets and load events.
// Never copy those scripts into the SPA or expose a partially themed document.
const routeEvent = "hltv-md3-route-request";
const readyEvent = "hltv-md3-route-started";
export function notifyRouteOwner() {
  routeOwner()?.dispatchEvent(new CustomEvent(readyEvent));
}
export function routeOwner() {
  return VM_SPA && window.frameElement?.dataset.hltvMd3RouteFrame === "true" ? window.frameElement : null;
}

export function requestParentRoute(url, replace, tab) {
  const frame = routeOwner();
  if (!frame) return false;
  const event = new CustomEvent(routeEvent, {
    detail: JSON.stringify({ href: url.href, replace, tab }), cancelable: true
  });
  return !frame.dispatchEvent(event);
}

function waitForTheme(frame, signal, initial = false) {
  return new Promise((resolve, reject) => {
    let tick, checkedDocument, missingGuardSince;
    const timer = window.setTimeout(() => finish(new Error("Route timed out")), 30000);
    function abort() { finish(new Error("Route cancelled")); }
    function finish(error, result) {
      frame.removeEventListener(readyEvent, start);
      frame.removeEventListener("load", start);
      window.clearTimeout(timer);
      window.cancelAnimationFrame(tick);
      signal.removeEventListener("abort", abort);
      if (error) reject(error);
      else resolve(result);
    }
    function inspect() {
      const doc = frame.contentDocument;
      if (!doc) return finish(new Error("Route not accessible"));
      // The temporary document can exist before the requested URL commits.
      if (doc.URL === "about:blank") {
        tick = window.requestAnimationFrame(inspect);
        return;
      }
      const state = doc.documentElement?.dataset;
      if (state?.hltvMd3SurfaceState === "challenge") return finish(null, null);
      // A challenge may load without the userscript running inside the frame.
      if (doc !== checkedDocument && doc.readyState !== "loading") {
        checkedDocument = doc;
        missingGuardSince = performance.now();
        if (isSecurityChallenge(doc)) return finish(null, null);
      }
      // Some userscript managers only inject at the top level. A parsed
      // statistics page without prepaint cannot initialize its charts here.
      if (doc === checkedDocument && !state?.hltvMd3Guard && /^\/stats(?:\/|$)/.test(doc.location.pathname) &&
          performance.now() - missingGuardSince > 1500) return finish(null, null);
      if (state?.hltvMd3Native === "true" || state?.hltvMd3Original === "pending" ||
          state?.hltvMd3SurfaceState === "error" || doc.getElementById("hltv-md3-prepaint-error")) {
        return finish(new Error("Route requires a separate document"));
      }
      if (state?.hltvMd3Guard === "active" && state.hltvMd3SurfaceState === "ready" &&
          state.hltvMd3SpaDocument && doc.getElementById("hltv-md3-appbar")) {
        return finish(null, doc);
      }
      tick = window.requestAnimationFrame(inspect);
    }
    function start() {
      frame.removeEventListener(readyEvent, start);
      frame.removeEventListener("load", start);
      inspect();
    }
    if (signal.aborted) return abort();
    signal.addEventListener("abort", abort, { once: true });
    // Reading contentDocument immediately can materialize about:blank and
    // cause document-start injection to run there instead of on the route.
    if (initial) {
      frame.addEventListener(readyEvent, start);
      frame.addEventListener("load", start);
    } else inspect();
  });
}

export async function prepareRouteFrame(url, controller, onRequest, onReload, onFailure) {
  const { signal } = controller;
  const frame = document.createElement("iframe");
  frame.dataset.hltvMd3RouteFrame = "true";
  frame.title = "HLTV Material 3";
  frame.allowFullscreen = true;
  frame.style.cssText = "display:block!important;visibility:visible!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;transition:none!important;margin:0;border:0;z-index:2147483645;background:var(--md-sys-color-surface,#f8f8ff)";
  function conceal() {
    frame.inert = true;
    frame.style.setProperty("opacity", "0", "important");
    frame.style.setProperty("pointer-events", "none", "important");
  }
  function reveal(doc) {
    if (doc !== frame.contentDocument || signal.aborted) throw new Error("Stale document");
    const view = doc.defaultView;
    view.addEventListener("pagehide", conceal, { once: true });
    // Native filters and tab hashes can update their own URL without a load.
    view.navigation?.addEventListener("currententrychange", () => {
      if (!frame.inert && frame.contentDocument === doc) onReload(doc);
    }, { signal });
    frame.title = doc.title;
    frame.inert = false;
    frame.style.setProperty("opacity", "1", "important");
    frame.style.removeProperty("pointer-events");
  }
  conceal();
  signal.addEventListener("abort", () => frame.remove(), { once: true });
  frame.addEventListener(routeEvent, event => {
    if (frame.inert || typeof event.detail !== "string") return;
    let request, destination;
    try {
      request = JSON.parse(event.detail);
      destination = new URL(request.href);
    } catch { return; }
    if (onRequest(destination, request.replace === true, request.tab === true)) event.preventDefault();
  });
  frame.src = url.href;
  document.documentElement.append(frame);
  const doc = await waitForTheme(frame, signal, true);
  if (!doc) return { needsDocument: true };
  // A control such as a native filter may reload just the frame.
  frame.addEventListener("load", async () => {
    if (!frame.inert || signal.aborted) return;
    try {
      const next = await waitForTheme(frame, signal);
      if (!next) return onFailure(frame.contentDocument?.URL);
      onReload(next);
      reveal(next);
    } catch {
      if (!signal.aborted) onFailure();
    }
  });
  return { frame, controller, doc, show: () => reveal(doc) };
}
