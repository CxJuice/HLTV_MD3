import { readSetting, writeSetting } from "../../core/settings.js";
import { normalizeRoutePath } from "../../core/routes.js";
import { location } from "../../core/navigation.js";
import { PAGE_ROOT_IDS } from "../../core/page-state.js";
import { pageListen, PageMutationObserver } from "../../core/resources.js";
const DISCLOSURE_STATE_KEY = "hltv-md3-disclosures-v1";
const persistentDisclosureControls = [
  "details:not(.md3-mobile-filters)",
  ".md3-result-disclosure-toggle",
  ".md3m-filter-section-toggle",
  ".md3ed-group-play-toggle",
  ".md3ed-group-row-toggle",
  ".md3ed-lineup-toggle",
  ".md3md-history-more",
  ".md3n-stream-more",
  ".md3n-match-more",
  ".md3t-show-more",
  ".md3aw-expandable-row",
  ".md3m-scoreboard",
  ".md3l-event-toggle",
  '.md3l-text-control[aria-controls="hltv-md3-live-chat"]',
  ".md3c-data-toggle"
].join(",");
function readDisclosureStates() {
  try {
    const data = JSON.parse(readSetting(DISCLOSURE_STATE_KEY, "{}"));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (_) {
    return {};
  }
}
function saveDisclosureStates(entries) {
  const states = readDisclosureStates();
  entries.forEach(([key, value]) => {
    delete states[key];
    states[key] = Boolean(value);
  });
  Object.keys(states).slice(0, Math.max(0, Object.keys(states).length - 500)).forEach((key) => delete states[key]);
  writeSetting(DISCLOSURE_STATE_KEY, JSON.stringify(states));
}
function disclosureLabel(node) {
  if (!node) return "";
  const label = node.matches("summary") && node.querySelector(":scope > strong") ? node.querySelector(":scope > span:first-child") : null;
  const copy = (label || node).cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"], [class*="-count"], .md3l-event-chevron, .md3m-filter-chevron, md-icon-button').forEach((child) => child.remove());
  return copy.textContent.replace(/\s+/g, " ").trim().split(" · ")[0].replace(/\s*\(\d+\)\s*$/, "").slice(0, 160);
}
function disclosureIdentity(node) {
  const classes = Array.from(node.classList).filter((name) => /^md3/.test(name) && name !== "md3-result-disclosure" && !/-(side-by-side|stacked)$/.test(name));
  const parts = [node.localName, classes.sort().join(".")];
  if (node.id && !/^md3-result-(section|tab)-\d+/.test(node.id)) parts.push("#" + node.id);
  const heading = node.querySelector(":scope > h1,:scope > h2,:scope > h3,:scope > header h2,:scope > header h3,:scope > summary");
  if (heading) parts.push(disclosureLabel(heading));
  if (node.dataset.chartId) parts.push("chart:" + node.dataset.chartId);
  if (node.matches("article,tr,td,th,.md3md-history-team,.md3l-event-group")) {
    const link = node.querySelector('a[href*="/matches/"],a[href*="/team/"],a[href*="/player/"],a[href*="/events/"]');
    if (link) parts.push(link.getAttribute("href").replace(/(\/(?:matches|team|player|events)\/\d+)\/[^?]*/, "$1"));
    const name = node.querySelector(".md3l-event-name,.md3r-team-name");
    if (name) parts.push(disclosureLabel(name));
  }
  return parts.filter(Boolean).join("|");
}
function disclosureStorageKey(control, root) {
  const context = [];
  for (let node = control.parentElement; node && node !== root; node = node.parentElement) {
    if (node.matches(".md3-mobile-filters")) continue;
    if (node.matches('section,article,aside,figure,tr,td,th,details,[role="tabpanel"],.md3md-history-team'))
      context.unshift(disclosureIdentity(node));
  }
  const own = control.matches("details") ? disclosureIdentity(control) : Array.from(control.classList).filter((name) => /^md3/.test(name) && name !== "md3-pill-action").sort().join(".");
  const scope = root.id + (root.id === "hltv-md3-generic-root" ? ":" + normalizeRoutePath(location.pathname) : "");
  return JSON.stringify([scope, ...context, own]);
}
function installDisclosurePersistence() {
  const rootSelector = [...PAGE_ROOT_IDS, "hltv-md3-streams-root"].map((id) => "#" + id).join(",");
  const bound = /* @__PURE__ */ new WeakMap();
  const restoring = /* @__PURE__ */ new WeakSet();
  const expansionValue = (node) => node.getAttribute("aria-expanded") ?? node.ariaExpanded;
  const expanded = (node) => node.matches("details") ? node.open : expansionValue(node) === "true";
  const bind = (node) => {
    if (bound.has(node) || !node.isConnected || node.closest("[data-md3-transient-disclosure]")) return;
    const root = node.closest(rootSelector);
    if (!root || !node.matches("details") && !["true", "false"].includes(expansionValue(node))) return;
    const key = node.dataset.md3DisclosureStorageKey || disclosureStorageKey(node, root);
    bound.set(node, key);
    node.dataset.md3DisclosureKey = key;
    const value = readDisclosureStates()[key];
    if (typeof value !== "boolean" || value === expanded(node)) return;
    restoring.add(node);
    try {
      if (node.matches("details")) node.open = value;
      else node.click();
    } finally {
      restoring.delete(node);
    }
  };
  const scan = (scope) => {
    if (!(scope instanceof Element) && scope !== document) return;
    if (scope instanceof Element && scope.closest("[data-md3-transient-disclosure]")) return;
    if (scope instanceof Element && scope.matches(persistentDisclosureControls)) bind(scope);
    scope.querySelectorAll(persistentDisclosureControls).forEach(bind);
  };
  const remember = (event) => {
    const target = event.target instanceof Element ? event.target : null;
    if (!target) return;
    const control = target.closest(persistentDisclosureControls);
    if (!control || restoring.has(control)) return;
    if (control.matches("details") && target.closest("summary")?.parentElement !== control) return;
    if (control.matches(".md3aw-expandable-row") && target.closest("a,button,input,select,textarea")) return;
    if (event.type === "keydown" && (!control.matches(".md3aw-expandable-row") || target !== control || event.repeat || !["Enter", " "].includes(event.key))) return;
    if (event.type === "click" && (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
    bind(control);
    const key = bound.get(control);
    if (!key) return;
    const next = !expanded(control);
    const entries = [[key, next]];
    if (control.matches(".md3ed-group-play-toggle")) {
      control.closest("section")?.querySelectorAll(".md3ed-group-row-toggle").forEach((row) => {
        bind(row);
        if (bound.has(row)) entries.push([bound.get(row), next]);
      });
    }
    saveDisclosureStates(entries);
  };
  pageListen(document, "click", remember, true);
  pageListen(document, "keydown", remember, true);
  scan(document);
  const observer = new PageMutationObserver((records) => {
    records.forEach((record) => record.addedNodes.forEach((node) => {
      if (node instanceof Element && (node.closest(rootSelector) || node.matches(rootSelector) || node.querySelector(rootSelector))) scan(node);
    }));
  });
  observer.observe(document.body, { childList: true, subtree: true });
}
export {
  DISCLOSURE_STATE_KEY,
  disclosureIdentity,
  disclosureLabel,
  disclosureStorageKey,
  installDisclosurePersistence,
  persistentDisclosureControls,
  readDisclosureStates,
  saveDisclosureStates
};
