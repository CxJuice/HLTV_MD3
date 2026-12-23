import { resolvePage, statsTabPath } from "./routes.js";
import { canAnimate, revealContent } from "../components/foundation/motion.js";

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

const tabGroups = groups.join(",");
const tabLinks = groups.map(group => group + " a[href]").join(",");

function visibleTab(doc, href) {
  return Array.from(doc.querySelectorAll(tabLinks)).find(link => link.href === href && link.getClientRects().length);
}

export function isTabLink(link) {
  return !!link.closest(tabGroups + ',a[role="tab"],a.md3-event-tab-link,a.md3r-tab,a.md3p-type-tab');
}

// A click identifies the exact row even when two levels link to the same URL.
// History traversal and requests forwarded by a route frame only have the URL.
export function tabLoadingAnchor(view, href, clicked) {
  const link = clicked?.getClientRects().length ? clicked : visibleTab(view.document, href);
  if (!link) return null;
  return { row: link.closest(tabGroups) || link, label: link.textContent.trim(), path: link.pathname };
}

// Start immediately on the mounted hub. If a tab requires a new runtime,
// carry only the unfinished part of the slide across the document swap.
export function beginEventTabMotion(doc, url) {
  const current = doc.querySelector('.md3-event-tab-nav [aria-current="page"]');
  if (!canAnimate(current)) return;
  const target = Array.from(current.parentElement.querySelectorAll("a[href]"))
    .find(link => link.href === url.href);
  if (!target || target === current) return;
  const center = link => {
    const rect = link.getBoundingClientRect();
    return rect.left + rect.width / 2;
  };
  function displacement(link) {
    const transform = doc.defaultView?.getComputedStyle(link, "::after").transform;
    return transform && transform !== "none" ? new window.DOMMatrixReadOnly(transform).m41 : 0;
  }
  const distance = center(current) - center(target);
  const offset = distance + displacement(current);
  const start = performance.now();
  function slide(link, delta, elapsed = 0) {
    link.style.setProperty("--event-tab-offset", delta + "px");
    link.style.setProperty("--event-tab-delay", -elapsed + "ms");
    link.classList.add("is-sliding");
    const animation = link.getAnimations({ subtree: true }).find(item => item.animationName === "md3-event-indicator");
    if (animation) animation.finished.then(() => resetSlide(link), () => {});
    else resetSlide(link);
  }
  function resetSlide(link) {
    link.classList.remove("is-sliding");
    link.style.removeProperty("--event-tab-offset");
    link.style.removeProperty("--event-tab-delay");
  }
  // Keep aria-current on the committed page until the destination is ready.
  resetSlide(current);
  current.classList.remove("is-active");
  target.classList.add("is-active");
  slide(target, offset);
  return next => {
    if (!next) {
      const x = displacement(target);
      resetSlide(target);
      target.classList.remove("is-active");
      current.classList.add("is-active");
      slide(current, x - distance);
      return;
    }
    const active = next.querySelector('.md3-event-tab-nav [aria-current="page"]');
    if (active?.href !== url.href) return;
    if (active !== target) slide(active, offset, performance.now() - start);
    const header = active.closest(".md3-event-tab-context");
    for (let panel = header?.nextElementSibling; panel; panel = panel.nextElementSibling) {
      revealContent(panel);
    }
  };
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
  const link = visibleTab(view.document, href);
  link?.focus({ preventScroll: true });
}
