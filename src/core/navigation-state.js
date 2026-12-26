export const nativeLocation = window.location;

// A pending render uses the destination URL before history is committed.
export const navigationState = {
  spaPageUrl: null,
  spaNavigation: null,
  spaSequence: 0,
  spaRuntimeReady: false,
  spaRefreshRegions() {},
  spaPauseRegions() {},
  spaLoading: null,
  spaSyncingHash: false,
  spaCommittedUrl: nativeLocation.href
};

export const spaDocumentId = "md3-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 9);

export const pageHistory = {
  pushState(state, unused, url) {
    this.write("pushState", state, unused, url);
  },
  replaceState(state, unused, url) {
    this.write("replaceState", state, unused, url);
  },
  write(method, state, unused, url) {
    if (navigationState.spaPageUrl) {
      if (url != null) navigationState.spaPageUrl = new URL(url, navigationState.spaPageUrl.href);
      return;
    }
    window.history[method]({ ...state, hltvMd3Spa: true }, unused, url);
    navigationState.spaCommittedUrl = nativeLocation.href;
  }
};
