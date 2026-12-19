import { homeStars, installStarFilter } from "./stars.js";
import { createStatus } from "../../communication/status.js";
import { createElement } from "../../foundation/element.js";
import { createList } from "../../collections/list.js";
import { createPillAction } from "../../actions/button.js";
import { homeMatchState } from "./model.js";
import { sourceHref, sourceText } from "../../../data/source.js";
import { buildHomeMatch } from "./match.js";
import { syncHomeMatchScore } from "./sync-home-match-score.js";
import { PageMutationObserver, pageFrame, pageListen, pageCancelFrame } from "../../../core/resources.js";
function installHomeMatchUpdates(root, module, sources, badges) {
  const engine = createElement("aside", "rightCol md3n-home-match-engine");
  engine.hidden = true;
  engine.setAttribute("aria-hidden", "true");
  const sourceList = createElement("aside");
  sources.forEach((source) => sourceList.append(source));
  engine.append(sourceList);
  const records = /* @__PURE__ */ new Map();
  const groups = /* @__PURE__ */ new Map();
  let completionOrder = 0;
  let frame = 0;
  let initialized = false;
  let starredOnly = false;
  const empty = createStatus({tag:"p",className:"md3n-home-empty",label:"No matches listed right now. View the full schedule for updates.",kind:"status"});
  const announcement = createElement("span", "md3n-home-heading");
  announcement.setAttribute("role", "status");
  announcement.setAttribute("aria-live", "polite");
  module.content.append(announcement);
  for (const [state, title] of [["live", "Live now"], ["upcoming", "Upcoming"], ["finished", "Just finished"]]) {
    const group = createElement("section", "md3n-match-group");
    group.dataset.group = state;
    const heading = createElement("h3", "md3n-match-group-heading", title);
    heading.id = "md3n-home-matches-" + state;
    const count = createElement("span", "md3n-match-group-count");
    const list = createList({ tag: "div", className: "md3n-list md3n-match-list" });
    heading.append(count);
    group.setAttribute("aria-labelledby", heading.id);
    group.append(heading, list);
    const entry = { group, count, list, expanded: false, more: null };
    if (state === "upcoming") {
      list.id = "md3n-home-upcoming-list";
      list.setAttribute("role", "region");
      list.setAttribute("aria-label", "Upcoming matches list");
      const more = createPillAction({ label: void 0, className: "md3n-match-more", primary: false, compact: false });
      more.setAttribute("aria-expanded", "false");
      more.setAttribute("aria-controls", list.id);
      more.addEventListener("click", () => {
        entry.expanded = !entry.expanded;
        if (!entry.expanded) list.scrollTop = 0;
        sync();
      });
      entry.more = more;
      group.append(more);
    }
    groups.set(state, entry);
    module.content.append(group);
  }
  module.content.append(empty);
  const sync = () => {
    frame = 0;
    const currentSources = new Set(engine.querySelectorAll(".hotmatch-box"));
    for (const source of records.keys()) if (!currentSources.has(source)) records.delete(source);
    for (const source of currentSources) {
      const state = homeMatchState(source);
      let record = records.get(source);
      const stars = homeStars(source);
      const teams = source.querySelector("[team1][team2]") || source;
      const signature = [
        state, stars, teams.getAttribute("team1"), teams.getAttribute("team2"),
        sourceHref(source),
        source.getAttribute("title"),
        sourceText(source, [".teamrows"]),
        sourceText(source, [".placeholderrow"]),
        sourceText(source, [".middleExtra", ".match-time", ".matchTime"]),
        source.querySelectorAll(".twoRowExtraRow").length,
        Array.from(source.querySelectorAll("[data-livescore-team]")).map((node) => node.getAttribute("data-livescore-team")).join(",")
      ].join("\0");
      const completed = initialized && state === "finished" && record?.state !== "finished";
      const finishedAt = completed ? ++completionOrder : record?.finishedAt || 0;
      if (!record || record.signature !== signature) {
        record = {
          state,
          signature, stars,
          finishedAt,
          card: state !== "finished" || finishedAt ? buildHomeMatch(source, { includeFinished: true, badges }) : null
        };
        records.set(source, record);
      }
      const scoreSignature = Array.from(source.querySelectorAll(".twoRowExtraRow")).map((node) => node.textContent.replace(/\s+/g, "")).join("|");
      if (record.card && record.scoreSignature !== scoreSignature) {
        syncHomeMatchScore(record.card, source);
        record.scoreSignature = scoreSignature;
      }
    }
    let activeCount = 0;
    for (const [state, { group, count, list, more, expanded }] of groups) {
      let rows = Array.from(records.values()).filter((record) => record.state === state && record.card && (!starredOnly || record.stars));
      if (state === "finished") rows.sort((a, b) => b.finishedAt - a.finishedAt);
      if (state === "finished") rows = rows.slice(0, 2);
      const cards = rows.map((record) => record.card);
      const current = Array.from(list.children);
      if (cards.length !== current.length || cards.some((card, index) => card !== current[index])) {
        list.replaceChildren(...cards);
        // Star filtering can detach a card while its logo lookup is in flight.
        badges.refresh(list);
      }
      cards.forEach((card, index) => {
        card.hidden = state === "upcoming" && !expanded && index >= 6;
      });
      if (more) {
        group.dataset.expanded = String(expanded);
        list.tabIndex = expanded ? 0 : -1;
        more.hidden = cards.length <= 6;
        more.setAttribute("aria-expanded", String(expanded));
        const label = expanded ? "Show fewer upcoming matches" : `Show all ${cards.length} upcoming matches`;
        if (more.textContent !== label) more.textContent = label;
      }
      group.hidden = cards.length === 0;
      count.textContent = String(cards.length);
      if (state !== "finished") activeCount += cards.length;
    }
    empty.hidden = activeCount > 0 || groups.get("finished").list.childElementCount > 0;
    const message = `${groups.get("live").list.childElementCount} live, ${groups.get("upcoming").list.childElementCount} upcoming, ${groups.get("finished").list.childElementCount} just finished`;
    if (announcement.textContent !== message) announcement.textContent = message;
    initialized = true;
  };
  const emptyLabel = empty.textContent;
  installStarFilter(module.section, "matches", enabled => {
    starredOnly = enabled;
    empty.textContent = enabled ? "No starred matches right now." : emptyLabel;
    groups.get("upcoming").list.scrollTop = 0;
    sync();
  });
  sync();
  const observer = new PageMutationObserver(() => {
    if (!root.isConnected) {
      observer.disconnect();
      return;
    }
    if (!frame) frame = pageFrame(sync);
  });
  observer.observe(engine, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["team1", "team2", "stars", "class", "filteraslive", "title", "data-livescore-current-map-score", "data-livescore-match"]
  });
  const visibleScores = new PageMutationObserver((changes) => {
    const cards = /* @__PURE__ */ new Set();
    changes.forEach((change) => {
      const target = change.target instanceof Element ? change.target : change.target.parentElement;
      const card = target?.closest(".md3n-current-score")?.closest(".md3n-match-card[data-state=live]");
      if (card) cards.add(card);
    });
    cards.forEach((card) => {
      const known = Array.from(card.querySelectorAll(".md3n-current-score")).some((node) => /^\d+$/.test(node.textContent.trim()));
      const status = card.querySelector(".md3n-match-time");
      const label = known ? "LIVE" : "Score pending";
      if (status && status.textContent !== label) status.textContent = label;
    });
  });
  visibleScores.observe(module.content, { childList: true, characterData: true, subtree: true });
  pageListen(window, "pagehide", () => {
    observer.disconnect();
    visibleScores.disconnect();
    pageCancelFrame(frame);
  }, { once: true });
  return engine;
}
export {
  installHomeMatchUpdates
};
