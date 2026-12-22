import {createListItem} from "../../collections/list-item.js";
import { createElement } from "../../foundation/element.js";
import { createList } from "../../collections/list.js";
import { createButton } from "../../actions/button.js";
import { pageHistory, location } from "../../../core/navigation.js";
import { pageFrame, pageListen, pageCancelFrame, PageResizeObserver, pageTimeout } from "../../../core/resources.js";
function buildMatchSectionTimeline(root) {
  const sectionHashes = new Map([
    ["hltv-md3-match-stats", "#match-stats"],
    ["hltv-md3-match-betting", "#betting"],
    ["hltv-md3-match-lineups", "#lineups"],
    ["hltv-md3-match-map-comparison", "#map-stats"],
    ["hltv-md3-match-history", "#past-matches"]
  ]);
  const entries = [
    [root.querySelector(".md3md-native-scorebot") ? "Live Demo" : "Scoreboard", "scoreboard"],
    ["Maps", "maps"],
    [root.querySelector("#hltv-md3-match-media h2")?.textContent || "Rewatch", "media"],
    ["Stats", "stats"],
    ["Betting", "betting"],
    ["Lineups", "lineups"],
    ["Map stats", "map-comparison"],
    ["Player of the match", "mvp"],
    ["Past matches", "history"],
    ["Other matches", "related"],
    ["Discussion", "comments"]
  ].map(([label, key]) => ({ label, target: root.querySelector("#hltv-md3-match-" + key) })).filter(({ target }) => target);
  if (!entries.length) return null;
  // Follow the rendered order, including post-match stats before replays.
  entries.sort((a, b) => a.target.compareDocumentPosition(b.target) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1);
  const nav = createElement("nav", "md3md-timeline");
  nav.setAttribute("aria-label", "Match sections");
  nav.append(createElement("p", "md3md-timeline-title", "On this page"));
  const list = createList({ tag: "ol", className: "md3md-timeline-list" });
  list.id = "hltv-md3-match-section-links";
  const narrow = matchMedia("(max-width: 800px)");
  let expanded = false;
  const toggle = createButton({ variant: "text", label: "Match sections", className: "md3-result-action md3md-timeline-toggle", onClick: () => {
    expanded = !expanded;
    syncMenu();
  }, href: void 0 });
  toggle.setAttribute("aria-controls", list.id);
  const syncMenu = () => {
    list.hidden = narrow.matches && !expanded;
    toggle.setAttribute("aria-expanded", String(!list.hidden));
  };
  nav.append(toggle, list);
  const activate = (entry) => entries.forEach((item) => {
    if (item === entry) item.link.setAttribute("aria-current", "location");
    else item.link.removeAttribute("aria-current");
  });
  const visit = (entry, behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth") => {
    entry.target.dispatchEvent(new Event("md3-section-open"));
    expanded = false;
    syncMenu();
    activate(entry);
    const title = entry.target.querySelector("h2");
    if (title) {
      title.tabIndex = -1;
      title.focus({ preventScroll: true });
    }
    entry.target.scrollIntoView({ behavior, block: "start" });
  };
  const addLink = (entry, first = false) => {
    const item = createListItem({className:"",label:undefined});
    if (entry.target.id === "hltv-md3-match-betting") item.setAttribute("data-md3-betting", "");
    const link = createElement("a", "md3md-timeline-link", entry.label);
    link.href = sectionHashes.get(entry.target.id) || "#" + entry.target.id;
    link.addEventListener("click", (event) => {
      if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      pageHistory.replaceState(history.state, "", link.hash);
      visit(entry);
    });
    entry.link = link;
    item.append(link);
    if (first) list.prepend(item);
    else list.append(item);
  };
  entries.forEach(entry => addLink(entry));
  let frame = 0;
  const update = () => {
    frame = 0;
    let current;
    for (const entry of entries) {
      if (!entry.target.getClientRects().length) continue;
      if (!current || entry.target.getBoundingClientRect().top <= 132) current = entry;
    }
    activate(current);
  };
  const schedule = () => {
    if (!frame) frame = pageFrame(update);
  };
  const lifecycle = new AbortController();
  root.addEventListener("md3-scoreboard-added", () => {
    const target = root.querySelector("#hltv-md3-match-scoreboard");
    if (!target || entries.some(entry => entry.target === target)) return;
    const entry = { label: target.querySelector(".md3md-native-scorebot") ? "Live Demo" : "Scoreboard", target };
    entries.unshift(entry);
    addLink(entry, true);
    schedule();
  }, { once: true, signal: lifecycle.signal });
  pageListen(window, "scroll", schedule, { passive: true, signal: lifecycle.signal });
  pageListen(window, "resize", schedule, { passive: true, signal: lifecycle.signal });
  pageListen(document, "md3-betting-visibility", schedule, { signal: lifecycle.signal });
  root.addEventListener("md3-section-toggle", schedule, { capture: true, signal: lifecycle.signal });
  narrow.addEventListener("change", syncMenu, { signal: lifecycle.signal });
  pageListen(window, "pagehide", () => {
    lifecycle.abort();
    pageCancelFrame(frame);
  }, { once: true });
  syncMenu();
  activate(entries[0]);
  pageFrame(() => {
    const initial = entries.find(({ target, link }) => link.hash === location.hash || "#" + target.id === location.hash);
    if (!initial || !initial.target.getClientRects().length) return update();
    visit(initial, "instant");
    // Late fonts, maps and media can resize the cards above a deep link.
    // Stop aligning immediately when the reader starts navigating.
    const align = () => initial.target.scrollIntoView({ behavior: "instant", block: "start" });
    if (!PageResizeObserver) return;
    const sizes = new PageResizeObserver(align);
    const stop = () => {
      sizes.disconnect();
      cleanups.forEach(remove => remove());
    };
    const cleanups = ["pointerdown", "wheel", "keydown", "hashchange", "pagehide"].map(type =>
      pageListen(window, type, stop, { capture: true, passive: true }));
    sizes.observe(root);
    pageTimeout(stop, 1500);
  });
  return nav;
}
export {
  buildMatchSectionTimeline
};
