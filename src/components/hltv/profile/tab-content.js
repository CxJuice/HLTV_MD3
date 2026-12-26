import { createStatus } from "../../communication/status.js";
import { decorateTeamInfoPanel } from "./panels/team-info-panel.js";
import { decoratePlayerInfoPanel } from "./panels/player-info-panel.js";
import { decoratePlayerTeamsPanel } from "./panels/player-teams-panel.js";
import { decoratePlayerAchievementsPanel } from "./panels/player-achievements-panel.js";
import { decoratePlayerTrophiesPanel } from "./panels/player-trophies-panel.js";
import { decoratePlayerFaceitPanel } from "./panels/player-faceit-panel.js";
import { decorateRosterPanel } from "./panels/roster-panel.js";
import { decorateEventsPanel } from "./panels/events-panel.js";
import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
import { profileSubnavSelectedIndex } from "./subnav-selected-index.js";
import { buildProfileSegmentedNavigation } from "./segmented-navigation.js";
import { createCard } from "../../containment/card.js";
import { renderProfileDataNode } from "./data-node.js";
import { createPillAction } from "../../actions/button.js";
import { pageFrame } from "../../../core/resources.js";
import { buildTeamInfoPanel } from "./panels/team-info-content.js";
import { buildProfileNewsPanel } from './panels/news-panel.js';
import { buildProfileLiveMatch } from './live-match.js';
import { buildPlayerLoadout } from "./player-loadout.js";
import { buildProfileStickers } from "./team-stickers.js";
import { profileContentChildren } from "./content-children.js";
import { decorateTeamAchievementsPanel } from "./panels/team-achievements-panel.js";
import { prepareEventCalendar } from "./event-calendar-source.js";
import { sectionTitle, buildPanelSection, appendPanelItem, decorateRecentMatches } from "./panel-section.js";

function renderPlayerStickerGrid(source) {
  const grid = createElement("div", "md3p-sticker-grid md3p-player-sticker-grid md3p-data-grid");
  // One Major can have separate champion, regular and ranked grids.
  for (const sticker of source.querySelectorAll("a.sticker-container[href]")) {
    const link = renderProfileDataNode(sticker.cloneNode(true), { remaining: 150, images: 4 });
    if (link) grid.append(link);
  }
  return grid;
}
function buildProfileTabContent(sourcePanel, onSubnavChange) {
  if (sourcePanel?.closest(".teamProfile") && sourcePanel.id === "infoBox") return buildTeamInfoPanel(sourcePanel);
  if (sourcePanel?.id === 'newsBox' && sourcePanel.closest('.playerProfile,.teamProfile')) return buildProfileNewsPanel(sourcePanel);
  const content = createElement("div", "md3p-panel-grid");
  const isNewsPanel = sourcePanel?.id === "newsBox";
  const isRosterPanel = sourcePanel?.id === "rosterBox";
  const isMatchesPanel = sourcePanel?.id === "matchesBox";
  const isStatsPanel = sourcePanel?.id === "statsBox";
  const isPlayerTeamsPanel = sourcePanel?.id === "teamsBox" && Boolean(sourcePanel?.closest(".playerProfile"));
  const isPlayerTrophiesPanel = sourcePanel?.id === "trophiesBox" && Boolean(sourcePanel?.closest(".playerProfile"));
  const isPlayerFaceitPanel = sourcePanel?.id === "faceitBox" && Boolean(sourcePanel?.closest(".playerProfile"));
  const isAchievementsPanel = sourcePanel?.id === "achievementBox" || sourcePanel?.id === "achievementsBox";
  const isPlayerAchievementsPanel = isAchievementsPanel && Boolean(sourcePanel?.closest(".playerProfile"));
  const isEventsPanel = /events?/i.test(sourcePanel?.id || "") || /#tab-eventsBox\b/i.test(location.hash) || /upcoming events calendar/i.test(sourcePanel?.textContent.slice(0, 1200) || "");
  if (isNewsPanel) content.classList.add("md3p-panel-news");
  if (isRosterPanel) content.classList.add("md3p-panel-roster");
  if (isMatchesPanel) content.classList.add("md3p-panel-matches");
  if (isStatsPanel) content.classList.add("md3p-panel-stats");
  if (isPlayerTeamsPanel) content.classList.add("md3p-panel-teams");
  if (isPlayerTrophiesPanel) content.classList.add("md3p-panel-player-trophies");
  if (isPlayerFaceitPanel) content.classList.add("md3p-panel-player-faceit");
  if (isAchievementsPanel) content.classList.add("md3p-panel-achievements");
  if (isPlayerAchievementsPanel) content.classList.add("md3p-panel-player-achievements");
  if (isEventsPanel) content.classList.add("md3p-panel-events");
  const sourceSubnav = sourcePanel?.querySelector(':scope > .sub-navigation,:scope > .profile-section > .sub-navigation') || null;
  const sourceSubnavIndex = sourceSubnav ? profileSubnavSelectedIndex(sourceSubnav) : -1;
  const sourceSubnavItem = sourceSubnav && sourceSubnavIndex >= 0 ? sourceSubnav.children[sourceSubnavIndex] : null;
  const subnavTarget = sourceSubnavItem?.getAttribute("data-target") || "";
  const targetPanel = subnavTarget.startsWith("#") ? sourcePanel.querySelector("#" + CSS.escape(subnavTarget.slice(1))) : null;
  const selectedSourcePanel = targetPanel && sourcePanel.contains(targetPanel) ? targetPanel : sourcePanel;
  const children = profileContentChildren(selectedSourcePanel).filter(
    (child) => child !== sourceSubnav && !child.hidden && !child.classList.contains("hidden") && !child.matches(".section-spacer, script, style")
  );
  const isPlayerInfoPanel = Boolean(sourcePanel?.closest(".playerProfile")) && /^(?:retired|coach)?info(?:box)?$/i.test(sourcePanel?.id || "");
  if (sourceSubnav) content.append(buildProfileSegmentedNavigation(sourceSubnav, onSubnavChange));
  if (isEventsPanel && sourcePanel) prepareEventCalendar(sourcePanel);
  let cursor = 0;
  const appendBatch = () => {
    const batch = createElement("div", "md3p-panel-batch");
    if (!cursor && selectedSourcePanel !== sourcePanel) batch.id = "hltv-md3-subpanel-" + selectedSourcePanel.id;
    let budget = { remaining: 800, images: isPlayerInfoPanel ? 128 : 32 };
    let section = null;
    let processed = 0;
    while (cursor < children.length && processed < 36) {
      const child = children[cursor++];
      processed += 1;
      if (isPlayerInfoPanel && child.matches("#skins-loadout")) {
        const loadout = buildPlayerLoadout(child);
        if (loadout) {
          batch.append(loadout);
          section = null;
          continue;
        }
      }
      if (isPlayerInfoPanel && child.matches('.currently-playing-wrapper')) {
        const liveMatch = buildProfileLiveMatch(child);
        if (liveMatch) {
          batch.append(liveMatch);
          section = null;
          continue;
        }
      }
      const rosterToolbarTitle = isRosterPanel && child.matches(".flex-justify,.profile-section-header") ? child.querySelector(":scope > h2.standard-headline")?.textContent.replace(/\s+/g, " ").trim() || "" : "";
      const isRosterToolbarHeading = /^roster timeline\b|^transfers\b/i.test(rosterToolbarTitle);
      const isHeading = child.matches("h1,h2,h3,.standard-headline,.headline,.headline-with-action,.profile-section-header") || isRosterToolbarHeading;
      if (isHeading || child.matches('.travel-calendar')) budget = { remaining: 1200, images: isPlayerInfoPanel ? 128 : 48 };
      if (child.matches('.travel-calendar')) {
        section = createCard({ className: 'md3p-data-card md3p-data-card-wide md3p-calendar-card' });
        const calendar = renderProfileDataNode(child, budget);
        if (calendar) section.append(calendar);
        batch.append(section);
        section = null;
        continue;
      }
      const isStickerSection = child.matches(".major-stickers");
      if (isPlayerInfoPanel && isStickerSection && child.querySelector(".popup-component-content .major-stickers .stickers-wrap")) {
        batch.append(buildProfileStickers(child, renderPlayerStickerGrid));
        section = null;
        continue;
      }
      if (isNewsPanel && child.matches(".subTab-newsYear") && section) {
        const year = child.textContent.replace(/\s+/g, " ").trim();
        if (year) section.append(createElement("h3", "md3p-data-heading md3p-data-subheading md3p-news-year", year));
        continue;
      }
      if (isNewsPanel && isHeading && !section) {
        const title = sectionTitle(child);
        if (title && /^News posts from \d{4}$/i.test(title)) {
          section = createCard({ tag: "section", className: "md3p-data-card md3p-data-card-wide", label: void 0 });
          section.append(createElement("h3", "md3p-data-heading md3p-data-subheading md3p-news-year", title));
          batch.append(section);
        } else if (title) {
          batch.append(createElement("h3", "md3p-profile-panel-heading", title));
        }
        continue;
      }
      if (isHeading || isStickerSection) {
        section = buildPanelSection(child, budget, { isHeading, isStickerSection, isRosterPanel, isRosterToolbarHeading });
        batch.append(section);
        continue;
      }
      // Modern player profiles put several complete modules inside sibling
      // wrappers. Start a new module instead of folding inventory into stats.
      if (isPlayerInfoPanel && section?.childElementCount && child.querySelector("h2,h3")) section = null;
      if (!section) {
        section = createCard({ tag: "section", className: "md3p-data-card", label: void 0 });
        batch.append(section);
      }
      appendPanelItem(section, child, budget, isRosterPanel);
    }
    if (batch.childElementCount) content.append(batch);
    decorateTeamInfoPanel({ sourcePanel, content });
    decoratePlayerInfoPanel({ isPlayerInfoPanel, content, sourcePanel });
    decoratePlayerTeamsPanel({ isPlayerTeamsPanel, content, sourcePanel });
    decoratePlayerAchievementsPanel({ isPlayerAchievementsPanel, content });
    decoratePlayerTrophiesPanel({ isPlayerTrophiesPanel, content });
    decoratePlayerFaceitPanel({ isPlayerFaceitPanel, content });
    if (isStatsPanel) decorateRecentMatches(content);
    decorateRosterPanel({ isRosterPanel, content });
    decorateEventsPanel({ isEventsPanel, content });
    decorateTeamAchievementsPanel({ sourcePanel, content });
    if (cursor < children.length) {
      const more = createPillAction({ label: "Show more", className: "md3p-more-button", primary: false, compact: false });
      more.type = "button";
      more.addEventListener("click", () => {
        more.remove();
        appendBatch();
      }, { once: true });
      content.append(more);
    }
  };
  appendBatch();
  if (!content.childElementCount) content.append(createStatus({tag:"p",className:"md3p-empty",label:"No data available for this section.",kind:"status"}));
  content.querySelectorAll(".md3p-profile-subnav").forEach((navigation) => {
    navigation.querySelectorAll(".md3p-profile-subnav-item[data-md3-profile-subnav-index]").forEach((control) => {
      control.addEventListener("click", () => {
        if (isPlayerAchievementsPanel) {
          const sourceNavigation = sourcePanel?.querySelector(".sub-navigation");
          const sourceItem = sourceNavigation?.children[Number(control.dataset.md3ProfileSubnavIndex)];
          const sourceTarget = sourceItem?.getAttribute("data-target") || "";
          const targetId = sourceTarget.match(/^#([\w-]+)$/)?.[1] || "";
          const targetPanel2 = targetId ? sourcePanel.querySelector(`#${CSS.escape(targetId)}`) : null;
          const sourcePanels = Array.from(sourceNavigation?.parentElement?.children || []).filter(
            (node) => node !== sourceNavigation && node.matches("div") && (node.id || node.querySelector(".achievement-table,.empty-state"))
          );
          const selectedPanel = targetPanel2 || sourcePanels[Number(control.dataset.md3ProfileSubnavIndex)] || null;
          if (selectedPanel) sourcePanels.forEach((sourcePanelNode) => {
            const isSelected = sourcePanelNode === selectedPanel;
            sourcePanelNode.hidden = !isSelected;
            sourcePanelNode.classList.toggle("hidden", !isSelected);
          });
        }
        pageFrame(() => onSubnavChange?.());
      });
    });
  });
  return content;
}
export {
  buildProfileTabContent
};
