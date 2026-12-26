import { PAGE_ROOT_IDS, PAGE_ROOT_SELECTOR } from "./routes.js";

export function createPageState() {
  return {
    matchCardsBySource: new WeakMap(),
    selectedMatchDateRange: { start: "", end: "" },
    draftMatchDateRange: { start: "", end: "" },
    selectedMatchCalendarMonth: "",
    activeProfilePanelRefresh: null
  };
}

const pageState = createPageState();
const genericRefreshBoundSources = /* @__PURE__ */ new WeakSet();
const skinsRefreshBoundSources = /* @__PURE__ */ new WeakSet();
const skinsChartRangeBound = /* @__PURE__ */ new WeakSet();
const skinsSourceObservers = /* @__PURE__ */ new WeakMap();
const skinsChartOrigins = /* @__PURE__ */ new WeakMap();
const preservedTypeaheadPlaceholders = /* @__PURE__ */ new WeakMap();
const sourceImageCandidateCache = /* @__PURE__ */ new WeakMap();
const matchDataCache = /* @__PURE__ */ new WeakMap();
const matchScoreboardExpansion = /* @__PURE__ */ new WeakMap();
const profileSubnavSelectionOverrides = /* @__PURE__ */ new WeakMap();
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
