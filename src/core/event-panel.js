import { normalizeRoutePath, resolvePage } from "./routes.js";
import { PageResourceScope, resourcesState } from "./resources.js";
import { rebuildEventDetail } from "../pages/event-detail.js";
import { rebuildMatchesPage } from "../pages/matches.js";
import { rebuildResultsContent } from "../pages/results.js";
import { rebuildGalleryAlbum } from "../pages/gallery.js";
import { mountStatsIndex } from "../pages/stats-player.js";

const panels = {
  eventDetail: [".contentCol .event-page", "md3ed-mounted", rebuildEventDetail],
  matches: [".contentCol .matches-v4", "md3-matches-mounted", rebuildMatchesPage],
  results: [".contentCol .results", "md3-results-mounted", rebuildResultsContent],
  galleryAlbum: [".contentCol .gallery", "md3-gallery-album-mounted", rebuildGalleryAlbum],
  stats: [".contentCol > .stats-section", "md3ts-mounted"]
};

// Album ids and event ids are unrelated. Trust the links of the mounted
// event hub, then verify them again against the response before committing.
export function eventPanelFor(from, to, doc) {
  const previous = resolvePage(normalizeRoutePath(from.pathname));
  const next = resolvePage(normalizeRoutePath(to.pathname));
  if (!panels[previous.builder] || !panels[next.builder] || previous.builder === next.builder) return null;
  const header = doc.getElementById(previous.rootId)?.querySelector(":scope > .md3-event-tab-context");
  if (!header?.parentElement.parentElement.matches(".colCon")) return null;
  const links = Array.from(header.querySelectorAll(".md3-event-tab-link"));
  return links.some(a => a.href === to.href) && links.some(a => a.href === from.href) ? header : null;
}

const eventSessions = new WeakMap();

export function buildEventPanel(header, body, url) {
  const page = resolvePage(normalizeRoutePath(url.pathname));
  const [selector, mounted, render] = panels[page.builder];
  const source = body.querySelector(selector);
  if (!source || source.querySelector(".matches-sidebar-wrapper, [data-match-pin-btn]")) return null;
  const tabs = source.querySelectorAll(".event-hub-bottom a[href]");
  const links = header.querySelectorAll(".md3-event-tab-link");
  if (tabs.length !== links.length || Array.from(tabs).some((a, i) => new URL(a.getAttribute("href"), url).href !== links[i].href)) return null;
  const current = header.querySelector('[aria-current="page"]');
  const active = Array.from(links).find(link => link.href === url.href);
  if (!active || !current) return null;
  const root = header.parentElement;
  const grid = root.parentElement;
  const session = eventSessions.get(header) || { saved: new Map(), active: null };
  const restore = session.saved.get(url.href);
  const stats = page.builder === "stats";
  const sidebar = stats && body.querySelector("#stats-sidebar");
  if (stats && !sidebar) return null;

  // Build off screen, without importing the site's layout or executing its scripts.
  const stage = document.createElement("div");
  const owner = resourcesState.activePageScope;
  const scope = restore ? restore.scope : new PageResourceScope();
  resourcesState.activePageScope = scope || owner;
  try {
    if (restore) stage.append(restore.panel);
    else if (stats) {
      const panel = document.createElement("div");
      panel.className = "contentCol";
      panel.id = page.rootId;
      panel.setAttribute("aria-label", "Statistics");
      panel.append(sidebar, source);
      stage.append(panel);
    } else render(source, stage);
  } catch (error) {
    scope?.dispose();
    throw error;
  } finally {
    resourcesState.activePageScope = owner;
  }
  const panel = stage.firstElementChild;
  if (!panel?.childElementCount) {
    scope?.dispose();
    return null;
  }
  if (!eventSessions.has(header)) {
    eventSessions.set(header, session);
    owner.cleanups.add(() => {
      session.active?.dispose();
      for (const saved of session.saved.values()) saved.scope?.dispose();
      session.saved.clear();
    });
  }
  for (const [, name] of Object.values(panels)) grid.classList.toggle(name, name === mounted);
  for (const link of links) {
    link.classList.toggle("is-active", link === active);
    if (link === active) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
  // Even moving the header to a different main can restart pseudo-element
  // animations and discard focus. Keep it connected throughout the commit.
  // HLTV initializes typeahead and the Swiss engine only once per document.
  // Retain those panels only within this event, pausing hidden observers.
  if (root.matches(".md3ts-root") || root.querySelector(".md3ed-swiss-card")) {
    for (const button of root.querySelectorAll('.stats-filter-chip-toggle[aria-expanded="true"],.md3so-filter-group[aria-expanded="true"]')) {
      button.setAttribute("aria-expanded", "false");
      const menu = button.nextElementSibling;
      if (menu?.matches(".md3so-options")) menu.hidden = true;
      else menu?.classList.add("hidden");
    }
    session.active?.pause();
    const saved = root.cloneNode(false);
    while (header.nextSibling) saved.append(header.nextSibling);
    session.saved.set(current.href, { panel: saved, scope: session.active });
  } else {
    session.active?.dispose();
    while (header.nextSibling) header.nextSibling.remove();
  }
  session.active = scope;
  session.saved.delete(url.href);
  root.id = panel.id;
  root.className = panel.className;
  if (panel.hasAttribute("aria-label")) root.setAttribute("aria-label", panel.getAttribute("aria-label"));
  else root.removeAttribute("aria-label");
  root.append(...panel.children);
  if (restore) scope?.resume();
  if (stats && !restore) {
    resourcesState.activePageScope = scope;
    try {
      mountStatsIndex();
      for (const elt of [source, sidebar]) {
        elt.dispatchEvent(new CustomEvent("htmx:load", { bubbles: true, detail: { elt } }));
      }
    } finally {
      resourcesState.activePageScope = owner;
    }
  }
  return root;
}
