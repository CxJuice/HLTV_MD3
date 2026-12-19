import { PAGE_ROOT_IDS, PAGE_ROOT_SELECTOR } from "./routes.js";
const pageState = {};
const genericRefreshBoundSources = /* @__PURE__ */ new WeakSet();
const skinsRefreshBoundSources = /* @__PURE__ */ new WeakSet();
const skinsChartRangeBound = /* @__PURE__ */ new WeakSet();
const skinsSourceObservers = /* @__PURE__ */ new WeakMap();
const skinsChartOrigins = /* @__PURE__ */ new WeakMap();
const preservedTypeaheadPlaceholders = /* @__PURE__ */ new WeakMap();
const sourceImageCandidateCache = /* @__PURE__ */ new WeakMap();
const matchDataCache = /* @__PURE__ */ new WeakMap();
const matchScoreboardExpansion = /* @__PURE__ */ new WeakMap();
pageState.matchCardsBySource = /* @__PURE__ */ new WeakMap();
pageState.selectedMatchDateRange = { start: "", end: "" };
pageState.draftMatchDateRange = { start: "", end: "" };
pageState.selectedMatchCalendarMonth = "";
const profileSubnavSelectionOverrides = /* @__PURE__ */ new WeakMap();
pageState.activeProfilePanelRefresh = null;
function restorePreservedTypeaheadWidgets(root) {
  if (!(root instanceof Element)) return;
  root.querySelectorAll(".md3p-preserved-typeahead").forEach((widget) => {
    const placeholder = preservedTypeaheadPlaceholders.get(widget);
    if (placeholder?.isConnected) placeholder.after(widget);
  });
}
export {
  PAGE_ROOT_IDS,
  PAGE_ROOT_SELECTOR,
  genericRefreshBoundSources,
  matchDataCache,
  matchScoreboardExpansion,
  pageState,
  preservedTypeaheadPlaceholders,
  profileSubnavSelectionOverrides,
  restorePreservedTypeaheadWidgets,
  skinsChartOrigins,
  skinsChartRangeBound,
  skinsRefreshBoundSources,
  skinsSourceObservers,
  sourceImageCandidateCache
};
