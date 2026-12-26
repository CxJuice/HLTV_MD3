import { createTabPanel } from "../../navigation/tab-panel.js";
import { buildProfileTabs } from "./tabs.js";
import { createStatus } from "../../communication/status.js";
import { location, navigationState, nativeLocation, pageHistory } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { buildProfileTabContent } from "./tab-content.js";
import { pageState } from "../../../core/page-state.js";
import { PageResizeObserver, pageFrame } from "../../../core/resources.js";
import { disposeProfileLiveMatches } from "./live-match.js";

export function buildProfilePanels(root, source, { isTeam, isCoach, player }) {
  const tabsSource = source.querySelector(".tab-wrapper .tab-holder");
  const sourceTabs = Array.from(tabsSource?.querySelectorAll(".tab[data-content-id]") || []);
  const panel = createElement("section", "md3p-panel");
  panel.id = "hltv-md3-profile-panel";
  createTabPanel({ element: panel });
  const requestedTab = location.hash.replace(/^#tab-/, "");
  const activeSourceTab = sourceTabs.find((item) => item.dataset.contentId === requestedTab) || sourceTabs.find((item) => item.classList.contains("active")) || sourceTabs[0];
  const tabs = buildProfileTabs({ sourceTabs, selectedSource: activeSourceTab, panelId: panel.id, label: isTeam ? "Team profile sections" : isCoach ? "Coach profile sections" : "Player profile sections", onSelect: (sourceTab, button) => selectTab(sourceTab, button) });
  let currentSourceTab = activeSourceTab;
  let currentSourceButton = null;
  const renderCurrentPanel = () => {
    if (!panel.isConnected && root.isConnected) return;
    const panelSource = currentSourceTab ? source.querySelector("#" + CSS.escape(currentSourceTab.dataset.contentId || "")) : null;
    if (currentSourceButton) panel.setAttribute("aria-labelledby", currentSourceButton.id);
    disposeProfileLiveMatches(panel);
    panel.replaceChildren(panelSource ? buildProfileTabContent(panelSource, renderCurrentPanel) : createStatus({tag:"p",className:"md3p-empty",label:"No data available for this section.",kind:"status"}));
  };
  pageState.activeProfilePanelRefresh = renderCurrentPanel;
  const revealProfileTab = (button) => {
    if (!tabs.isConnected || !button) return;
    if (typeof tabs.scrollToTab === "function") {
      void tabs.scrollToTab(button);
      return;
    }
    if (tabs.scrollWidth <= tabs.clientWidth) {
      tabs.scrollLeft = 0;
      return;
    }
    const tabsRect = tabs.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    if (buttonRect.left < tabsRect.left) tabs.scrollLeft -= tabsRect.left - buttonRect.left;
    else if (buttonRect.right > tabsRect.right) tabs.scrollLeft += buttonRect.right - tabsRect.right;
  };
  if (typeof ResizeObserver === "function") {
    const tabResizeObserver = new PageResizeObserver(() => revealProfileTab(currentSourceButton));
    tabResizeObserver.observe(tabs);
    tabs.__hltvMd3TabResizeObserver = tabResizeObserver;
  }
  const selectTab = (sourceTab, button) => {
    if (!sourceTab || !button) return;
    const panelId = sourceTab.dataset.contentId;
    const panelSource = source.querySelector("#" + CSS.escape(panelId));
    // HLTV updates the current entry with replaceState. Save a new entry first
    // for user selections. Imported pages already push one in their tab adapter.
    if (player && currentSourceButton && !navigationState.spaSyncingHash && !navigationState.spaPageUrl &&
        !document.body.dataset.hltvMd3SpaSource && nativeLocation.hash !== "#tab-" + panelId) {
      pageHistory.pushState(window.history.state, "", "#tab-" + panelId);
    }
    if (!navigationState.spaSyncingHash && !sourceTab.classList.contains("active")) sourceTab.click();
    // Direct links can render before HLTV binds its tabs. Keep the chosen source
    // visible to the renderer even when no native click listener ran.
    if (navigationState.spaSyncingHash || !sourceTab.classList.contains("active") || panelSource?.matches(".hidden,[hidden]")) {
      sourceTabs.forEach((item) => {
        const selected = item === sourceTab;
        item.classList.toggle("active", selected);
        const sourcePanel = source.querySelector("#" + CSS.escape(item.dataset.contentId || ""));
        if (sourcePanel) {
          sourcePanel.hidden = !selected;
          sourcePanel.classList.toggle("hidden", !selected);
        }
      });
    }
    if (!navigationState.spaPageUrl) navigationState.spaCommittedUrl = nativeLocation.href;
    tabs.querySelectorAll('[role="tab"]').forEach((tab) => {
      const selected = tab === button;
      tab.setAttribute("aria-selected", String(selected));
      tab.active = selected;
      tab.tabIndex = selected ? 0 : -1;
      tab.classList.toggle("is-active", selected);
    });
    currentSourceTab = sourceTab;
    currentSourceButton = button;
    renderCurrentPanel();
    pageFrame(() => revealProfileTab(button));
  };
  if (activeSourceTab) selectTab(activeSourceTab, tabs.children[sourceTabs.indexOf(activeSourceTab)]);
  return { tabs, panel };
}
