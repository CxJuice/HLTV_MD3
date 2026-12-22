import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { homeMatchState, collectTeamRows } from "../home/model.js";
import { nodeText } from "../../foundation/text.js";
import { sourceText } from "../../../data/source.js";
import { buildHomeMatch } from "../home/match.js";
import { syncHomeMatchScore } from "../home/sync-home-match-score.js";
import { PageMutationObserver, pageFrame } from "../../../core/resources.js";
function buildMatchRelated(columns, badges) {
  const native = columns.querySelector(".match-sidebar .upcoming-matches");
  if (!native?.querySelector(".otherMatch")) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-related", label: void 0 });
  section.id = "hltv-md3-match-related";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", "Other matches"), dataAnchor("/matches", "md3md-text-link", "Full schedule"));
  section.append(header);
  const groups = /* @__PURE__ */ new Map();
  for (const [state, label] of [["live", "Live now"], ["upcoming", "Upcoming"], ["finished", "Finished"]]) {
    const group = createElement("section", "md3md-related-group");
    group.dataset.state = state;
    const heading = createElement("h3", "md3md-related-heading", label);
    const count = createElement("span", "md3md-related-count");
    heading.id = "md3md-related-" + state;
    heading.append(count);
    group.setAttribute("aria-labelledby", heading.id);
    const list = createElement("div", "md3md-related-list");
    group.append(heading);
    if (state === "live") group.append(createElement("p", "md3md-muted", "Live scores show rounds, with maps won in parentheses."));
    group.append(list);
    groups.set(state, { group, list, count });
    section.append(group);
  }
  const records = /* @__PURE__ */ new Map();
  const sync = () => {
    const sources = Array.from(native.querySelectorAll(".otherMatch"));
    const active = new Set(sources);
    records.forEach((record, source) => {
      if (!active.has(source)) {
        record.card.remove();
        records.delete(source);
      }
    });
    let focusTarget = null;
    sources.forEach((source) => {
      const box = source.querySelector(".teambox") || source;
      const state = homeMatchState(source);
      const structure = JSON.stringify([source.getAttribute("href"), source.title, state, collectTeamRows(source), box.getAttribute("stars"), box.getAttribute("lan")]);
      const scoreSignature = JSON.stringify([Array.from(source.querySelectorAll(".twoRowExtraRow")).map(nodeText), sourceText(source, [".middleExtra", ".match-time", ".matchTime"])]);
      let record = records.get(source);
      if (!record || record.structure !== structure) {
        const card = buildHomeMatch(source, { includeFinished: true, badges });
        if (!card) return;
        const meta = [];
        const lan = box.getAttribute("lan");
        if (lan === "true" || lan === "false") meta.push(lan === "true" ? "LAN" : "Online");
        const stars = Math.max(0, Math.min(5, Number.parseInt(box.getAttribute("stars"), 10) || 0));
        if (stars) meta.push("★".repeat(stars));
        if (meta.length) card.append(createElement("span", "md3md-related-meta", meta.join(" · ")));
        const focused = record?.card === document.activeElement;
        record?.card.remove();
        record = { card, structure, scoreSignature, state };
        records.set(source, record);
        groups.get(state).list.append(card);
        if (focused) focusTarget = card;
      } else if (record.scoreSignature !== scoreSignature) {
        syncHomeMatchScore(record.card, source);
        record.scoreSignature = scoreSignature;
      }
    });
    groups.forEach(({ group, list, count }) => {
      const ordered = sources.map((source) => records.get(source)).filter((record) => record && record.state === group.dataset.state);
      ordered.forEach((record, index) => {
        if (list.children[index] !== record.card) list.insertBefore(record.card, list.children[index] || null);
      });
      group.hidden = ordered.length === 0;
      count.textContent = String(ordered.length);
    });
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  };
  sync();
  let frame = 0;
  const observer = new PageMutationObserver(() => {
    if (frame) return;
    frame = pageFrame(() => {
      frame = 0;
      if (section.isConnected) sync();
      else observer.disconnect();
    });
  });
  observer.observe(native, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class", "href", "title", "stars", "lan", "filteraslive", "src"] });
  return section;
}
export {
  buildMatchRelated
};
