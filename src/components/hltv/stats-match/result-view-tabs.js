import { startupPageKey, startupState, commitStartupPageRender } from "../../../core/startup.js";
import { normalizeRoutePath } from "../../../core/routes.js";
import {createTabPanel} from "../../navigation/tab-panel.js";
import { createStatus } from "../../communication/status.js";
import { navigationState, pageHistory } from "../../../core/navigation-state.js";
import { location } from "../../../core/navigation.js";
import { nodeText } from "../../foundation/text.js";
import { createElement } from "../../foundation/element.js";
import { createLinearProgress } from "../../communication/progress.js";
import { fetchResultData } from "./fetch-result-data.js";
import { buildResultOverviewContent } from "./result-overview-content.js";
import { buildResultMapLinks } from "./result-map-links.js";
import { renderResultDataView } from "./result-data-view.js";
import { createButton } from "../../actions/button.js";
import { createTabs } from "../../navigation/tabs.js";
function installResultViewTabs(root, source) {
  const nav = root.querySelector(".md3ms-view-links");
  if (!nav) return;
  const items = Array.from(source.querySelectorAll(".stats-top-menu-item-link")).map((native) => {
    const href = native.getAttribute("href"), key = new URL(href, location.href).pathname.match(/\/stats\/matches\/(performance|economy|heatmap)\//)?.[1] || "overview";
    return { label: nodeText(native).replace(/Beta$/, " · Beta"), value: key, href, panel: "hltv-md3-stat-view-" + key, selected: native.classList.contains("selected") };
  });
  const current = items.find((item) => item.selected) || items[0];
  if (!current) return;
  const currentPanel = createElement("div", "md3ms-view-content");
  currentPanel.append(...Array.from(root.children).filter((node) => !node.matches(".md3ms-hero,.md3ms-view-links,.md3ms-map-links")));
  root.append(currentPanel);
  const views = /* @__PURE__ */ new Map();
  items.forEach((item) => {
    const panel = item === current ? currentPanel : createElement("div", "md3ms-view-content");
    panel.id = item.panel;
    createTabPanel({element:panel});
    panel.hidden = item !== current;
    if (item !== current) root.append(panel);
    views.set(item.value, { panel, ready: item === current, maps: item === current ? root.querySelector(".md3ms-map-links") : null });
  });
  // Each view has distinct map destinations. A late response from a previous
  // selection must never replace the map navigation for the active tab.
  const syncMaps = (record) => {
    if (record.panel.hidden) return;
    const previous = root.querySelector(".md3ms-map-links");
    if (!previous) return;
    if (!record.maps) {
      previous.hidden = true;
      return;
    }
    record.maps.hidden = false;
    if (previous !== record.maps) previous.replaceWith(record.maps);
  };
  // The router handles popstate through its existing stats page transaction.
  const commitView = (item, record) => {
    if (!root.isConnected || record.panel.hidden || navigationState.spaNavigation) return;
    const url = new URL(item.href, location.href);
    if (url.origin !== location.origin || url.href === location.href) return;
    const scroll = [window.scrollX, window.scrollY];
    const state = { ...window.history.state, hltvMd3Scroll: scroll };
    pageHistory.replaceState(state, "", location.href);
    pageHistory.pushState(state, "", url.href);
    // Publish the new route and render key in the same task as the history
    // change, before the startup guard observes the replaced panel.
    root.dataset.hltvMd3Route = normalizeRoutePath(url.pathname);
    startupState.startupNavigationTarget = startupPageKey(url.href);
    commitStartupPageRender();
  };
  const load = async (item, record) => {
    record.panel.setAttribute("aria-busy", "true");
    const status = createStatus({tag:"div",className:"md3c-loading",label:undefined,kind:"status"});
    status.append(createElement("p", "", "Loading " + item.label + "…"));
    const progress = createLinearProgress({ className: "", label: void 0 });
    progress.indeterminate = true;
    progress.setAttribute("aria-label", "Loading " + item.label);
    status.append(progress);
    record.loading = true;
    record.panel.replaceChildren(status);
    try {
      const data = await fetchResultData(item.href);
      const content = createElement("div", "md3c-view");
      record.maps = buildResultMapLinks(data);
      if (item.value === "overview") {
        const holder = buildResultOverviewContent(data);
        content.append(...Array.from(holder.children));
      } else renderResultDataView(data, content, item.value, record.maps);
      record.panel.replaceChildren(content);
      syncMaps(record);
      record.ready = true;
      commitView(item, record);
    } catch (error) {
      const message = createStatus({tag:"div",className:"md3c-error",label:undefined,kind:"error"});
      message.append(createElement("p", "", "This view could not be loaded."), createButton({ variant: "text", label: "Retry", className: "md3-result-action ", onClick: () => load(item, record), href: void 0 }), createButton({ variant: "text", label: "Open source page", className: "md3-result-action ", onClick: null, href: item.href }));
      record.panel.replaceChildren(message);
    } finally {
      record.loading = false;
      record.panel.removeAttribute("aria-busy");
    }
  };
  const tabs = createTabs({ label: "Match statistics views", items, onSelect: (key) => {
    const record = views.get(key), item = items.find((entry) => entry.value === key);
    views.forEach((entry) => entry.panel.hidden = entry !== record);
    root.dataset.activeView = key;
    syncMaps(record);
    if (record.ready) commitView(item, record);
    else if (!record.loading) {
      load(item, record);
    }
  }, primary: true });
  tabs.classList.add("md3c-primary-nav");
  items.forEach((item, index) => views.get(item.value).panel.setAttribute("aria-labelledby", tabs.children[index].id));
  nav.replaceWith(tabs);
  root.dataset.activeView = current.value;
}
export {
  installResultViewTabs
};
