import {createListItem} from "../../collections/list-item.js";
import { createElement } from "../../foundation/element.js";
import { createIcon } from "../../foundation/svg.js";
import { createList } from "../../collections/list.js";
import { createButton } from "../../actions/button.js";
import { pageHistory, location } from "../../../core/navigation.js";
import { pageFrame, pageListen, pageCancelFrame, PageResizeObserver, pageTimeout } from "../../../core/resources.js";

const sectionIcons = {
  scoreboard: "M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2ZM8 21h8m-4-3v3M7 9v4m10-4v4m-5-3v.1m0 2v.1",
  maps: "m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2ZM9 3v16m6-14v16",
  media: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM10 8.5l5.5 3.5-5.5 3.5Z",
  stats: "M5 19V10m7 9V5m7 14v-6",
  betting: "m3 17 6-6 4 4 8-9m-6 0h6v6",
  lineups: "M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM2.5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 3.5 5v1",
  "map-comparison": "m12 3 10 5-10 5L2 8Zm-10 9 10 5 10-5M2 16l10 5 10-5",
  mvp: "M7 4h10v6a5 5 0 0 1-10 0ZM7 6H3v1a5 5 0 0 0 5 5m9-6h4v1a5 5 0 0 1-5 5m-4 3v5m-4 1h8",
  history: "M3 4v5h5M3 9a9 9 0 1 1 .6 7M12 7v5l3 2",
  related: "M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M7 14h2m3 0h2m-7 3h2",
  comments: "M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6 3V6a2 2 0 0 1 2-2ZM7.5 9h9m-9 4h6",
};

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
  ].map(([label, key]) => ({ label, key, target: root.querySelector("#hltv-md3-match-" + key) })).filter(({ target }) => target);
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
  let active;
  const activate = (entry) => {
    if (active === entry) return;
    active?.link.removeAttribute("aria-current");
    entry?.link.setAttribute("aria-current", "location");
    active = entry;
  };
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
    const link = createElement("a", "md3md-timeline-link");
    link.append(createIcon(sectionIcons[entry.key]), createElement("span", "", entry.label));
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
    const entry = { label: target.querySelector(".md3md-native-scorebot") ? "Live Demo" : "Scoreboard", key: "scoreboard", target };
    const stats = root.querySelector("#hltv-md3-match-stats");
    if (stats && !entries.some(item => item.target === stats)) {
      const added = { label: "Stats", key: "stats", target: stats };
      entries.unshift(added);
      addLink(added, true);
    }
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
