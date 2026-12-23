import { setPortraitTeam } from "../components/media/player-portrait.js";
import { rememberStatsColor } from "../components/hltv/stats/portraits.js";
import { appendPlayerPortrait } from "../components/media/portrait-placeholder.js";
import {createTabPanel} from "../components/navigation/tab-panel.js";
import { buildProfileTabs } from "../components/hltv/profile/tabs.js";
import { createStatus } from "../components/communication/status.js";
import { installProfileStyles } from "../components/hltv/profile/styles.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location, navigationState, nativeLocation, pageHistory } from "../core/navigation.js";
import { createElement } from "../components/foundation/element.js";
import { sourceImage, sourceText } from "../data/source.js";
import { appendDataImage, appendPlayerFlag } from "../components/media/image.js";
import { buildProfileTeamSummary } from "../components/hltv/profile/team-summary.js";
import { dataAnchor } from "../components/navigation/link.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { renderProfileDataNode } from "../components/hltv/profile/data-node.js";
import { buildProfileTabContent } from "../components/hltv/profile/tab-content.js";
import { pageState } from "../core/page-state.js";
import { PageResizeObserver, pageFrame } from "../core/resources.js";

import { buildProfileTeamRoster } from "../components/hltv/profile/team-roster.js";
import { disposeProfileLiveMatches } from "../components/hltv/profile/live-match.js";
import { buildProfileSpotlight } from "../components/hltv/profile/spotlight.js";
function rebuildProfilePage() {
  const team = document.querySelector(".teamProfile");
  const player = document.querySelector(".playerProfile");
  const source = team || player;
  const columns = source?.closest(".colCon");
  if (!source || !columns || columns.querySelector("#hltv-md3-profile-root")) return;
  installProfileStyles();
  const isTeam = Boolean(team);
  const isCoach = /^\/coach\/\d+(?:\/|$)/.test(normalizeRoutePath(location.pathname));
  const root = createElement("main", "md3p-root" + (isTeam ? " is-team" : isCoach ? " is-player is-coach" : " is-player"));
  root.id = "hltv-md3-profile-root";
  const hero = createElement("header", "md3p-hero");
  const heading = createElement("div", "md3p-hero-copy");
  const tabsSource = source.querySelector(".tab-wrapper .tab-holder");
  const sourceTabs = Array.from(tabsSource?.querySelectorAll(".tab[data-content-id]") || []);
  if (isTeam) {
    rememberStatsColor(location.href, source);
    const head = source.querySelector(".profileTopBox");
    const logo = sourceImage(head, ".profile-team-container .teamlogo:not(.night-only)", 128) || sourceImage(head, ".profile-team-container img", 128);
    const country = sourceImage(head, ".team-country .flag", 40);
    const name = sourceText(head, [".profile-team-name"]) || document.title.replace(/\s*[-|].*$/, "").trim();
    const identity = createElement("div", "md3p-identity");
    if (logo) appendDataImage(identity, logo, "md3p-team-logo", name);
    if (country) appendDataImage(identity, country, "md3p-country-flag", "");
    identity.append(createElement("h1", "md3p-title", name));
    const ranking = source?.querySelector(".profile-team-stats-container");
    const summary = ranking ? buildProfileTeamSummary(source) : null;
    heading.append(identity);
    if (summary) {
      const summaryCard = createElement("div", "md3p-hero-summary");
      summaryCard.append(summary);
      heading.append(summaryCard);
    }
  } else {
    const portrait = sourceImage(source, ".player-summary-stat-box-left-bodyshot, .bodyshot-img", 520);
    const nickname = sourceText(source, [".playerInfoWrapper .playerNickname"]) || document.title.replace(/\s*[-|].*$/, "").trim();
    const realName = sourceText(source, [".playerInfoWrapper .playerRealname", ".playerInfoWrapper .playerRealName"]);
    const info = source.querySelector(".playerInfoWrapper .playerInfo");
    const teamLink = info?.querySelector('a[href^="/team/"]');
    const heroArt = createElement("div", "md3p-player-art md3-portrait-backdrop");
    const frame = source.querySelector(".playerContainer");
    rememberStatsColor(location.href, frame);
    rememberStatsColor(teamLink?.href, frame);
    setPortraitTeam(heroArt, frame, frame?.querySelector('img[src*="/teamlogo/"]') || teamLink?.querySelector("img"));
    appendPlayerPortrait(heroArt, portrait, "md3p-player-portrait", portrait?.alt || nickname);
    const identity = createElement("div", "md3p-identity");
    identity.append(createElement("p", "md3p-kicker", isCoach ? "Coach profile" : "Player profile"), createElement("h1", "md3p-title", nickname));
    const flag = sourceImage(source, ".player-summary-stat-box-left-flag img.flag, .playerInfoWrapper :is(.playerRealname,.playerRealName) img.flag", 32);
    if (realName || flag) {
      const details = createElement("p", "md3p-real-name", realName);
      appendPlayerFlag(details, flag, "md3p-player-flag");
      identity.append(details);
    }
    if (teamLink) identity.append(dataAnchor(safeProfileHref(teamLink.getAttribute("href")), "md3p-current-team", teamLink.textContent.replace(/\s+/g, " ").trim()));
    const summary = info ? renderProfileDataNode(info, { remaining: 240, images: 6 }) : null;
    heading.append(identity);
    const roles = createElement("nav", "md3p-profile-types");
    roles.setAttribute("aria-label", "Profile type and stats");
    for (const item of source.querySelectorAll(".person-types a.person-type[href],a.player-summary-stat-box-left-btn[href]")) {
      const href = safeProfileHref(item.getAttribute("href"));
      const label = item.textContent.replace(/Inductee\s*\d{4}/i, "").replace(/\s+/g, " ").trim();
      if (!href || !label || Array.from(roles.children).some(link => link.href === href)) continue;
      const link = dataAnchor(href, "md3p-current-team", label);
      if (item.classList.contains("selected")) link.setAttribute("aria-current", "page");
      roles.append(link);
    }
    if (roles.childElementCount) heading.append(roles);
    if (summary) {
      const summaryCard = createElement("div", "md3p-hero-summary");
      summaryCard.append(summary);
      heading.append(summaryCard);
    }
    hero.append(heroArt);
  }
  hero.append(heading);
  const panel = createElement("section", "md3p-panel");
  panel.id = "hltv-md3-profile-panel";
  createTabPanel({element:panel});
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
  const roster = isTeam ? buildProfileTeamRoster(source) : null;
  const spotlight = buildProfileSpotlight(source);
  const trophyTimeline = spotlight.querySelector(".md3p-trophy-spotlight");
  root.append(hero);
  // Native profile order: identity, compact trophy strip, then section tabs.
  // Keep this outside the tab panel so switching sections preserves scroll.
  if (trophyTimeline) root.append(trophyTimeline);
  root.append(tabs);
  if (roster) root.append(roster);
  root.append(panel);
  if (spotlight.childElementCount) root.append(spotlight);
  columns.classList.add("md3p-mounted");
  if (isTeam) columns.classList.add("md3p-team-mounted");
  columns.append(root);
  if (location.hash === "#skins-loadout") pageFrame(() => root.querySelector("#hltv-md3-player-loadout")?.scrollIntoView());
}
export {
  rebuildProfilePage
};
