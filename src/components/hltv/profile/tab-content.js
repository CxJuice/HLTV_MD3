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
  if (isEventsPanel && sourcePanel) {
    const sourceNodes = Array.from(sourcePanel.querySelectorAll("*"));
    const monthPattern = /(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*20\d{2}/gi;
    const weekdayPattern = /\b(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b/gi;
    const datePattern = /\b(?:[1-9]|[12]\d|3[01])\b/g;
    const count = (text, pattern) => (text.match(pattern) || []).length;
    const sourceText2 = (node) => node.textContent.replace(/\s+/g, " ").trim();
    const monthSources = sourceNodes.map((node) => {
      const text = sourceText2(node);
      return { node, text, monthCount: count(text, monthPattern), weekdayCount: count(text, weekdayPattern), dateCount: count(text, datePattern) };
    }).filter(({ monthCount, weekdayCount, dateCount, text }) => monthCount === 1 && weekdayCount >= 5 && dateCount >= 20 && text.length <= 600);
    const calendarMonths = monthSources.filter(({ node }) => !monthSources.some((candidate) => candidate.node !== node && node.contains(candidate.node)));
    calendarMonths.forEach(({ node }) => {
      node.classList.add("calendar-month");
      const monthWalker = document.createTreeWalker(node, NodeFilter.SHOW_TEXT);
      const monthTextNodes = [];
      let monthTextNode = monthWalker.nextNode();
      while (monthTextNode) {
        monthTextNodes.push(monthTextNode);
        monthTextNode = monthWalker.nextNode();
      }
      monthTextNodes.forEach((item, index) => {
        item.nodeValue = item.nodeValue.replace(/(January|February|March|April|May|June|July|August|September|October|November|December)(?=20\d{2}\b)/gi, "$1 ");
        const nextText = monthTextNodes[index + 1]?.nodeValue || "";
        if (/^(?:January|February|March|April|May|June|July|August|September|October|November|December)$/i.test(item.nodeValue.trim()) && /^20\d{2}\b/.test(nextText.trim())) item.nodeValue = item.nodeValue.replace(/\s*$/, " ");
      });
      const descendants = [node, ...node.querySelectorAll("*")];
      descendants.forEach((item) => {
        const text = sourceText2(item);
        const weekdays = count(text, weekdayPattern);
        const dates = count(text, datePattern);
        const tokens = text ? text.split(" ") : [];
        if (count(text, monthPattern) === 0 && weekdays === 7 && dates === 0 && text.length <= 40) item.classList.add("calendar-weekdays");
        if (count(text, monthPattern) === 0 && weekdays === 0 && dates >= 20 && dates <= 31 && tokens.every((token) => /^\d{1,2}$/.test(token))) item.classList.add("calendar-dates");
        if (/^(?:Mon|Tue|Wed|Thu|Fri|Sat|Sun|[1-9]|[12]\d|3[01])$/i.test(text)) item.classList.add("calendar-day");
      });
    });
    const monthGridSource = sourceNodes.map((node) => ({ node, monthCount: node.querySelectorAll(".calendar-month").length, textLength: node.textContent.length })).filter(({ monthCount, textLength }) => monthCount >= 3 && textLength <= 4e3).sort((a, b) => a.textLength - b.textLength)[0];
    monthGridSource?.node.classList.add("calendar-months");
    const eventTeamSource = sourceNodes.map((node) => ({ node, links: node.querySelectorAll('a[href*="/team/"]').length, textLength: node.textContent.length })).filter(({ links, textLength }) => links >= 6 && textLength <= 420).sort((a, b) => a.textLength - b.textLength)[0];
    eventTeamSource?.node.classList.add("md3p-source-event-team-list");
  }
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
        const headingSource = child.matches("h1,h2,h3") ? child : child.querySelector(":scope > h1, :scope > h2, :scope > h3") || child;
        const title = headingSource.textContent.replace(/\s+/g, " ").trim();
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
        section = createCard({ tag: "section", className: "md3p-data-card", label: void 0 });
        if (isStickerSection) section.classList.add("md3p-data-card-wide");
        if (isHeading) {
          const headingSource = child.matches("h1,h2,h3") ? child : child.querySelector(":scope > h1, :scope > h2, :scope > h3") || child;
          const title = headingSource.textContent.replace(/\s+/g, " ").trim();
          if (isRosterPanel && /^roster timeline\b/i.test(title)) section.classList.add("md3p-roster-timeline-card");
          if (isRosterPanel && /^transfers\b/i.test(title)) section.classList.add("md3p-roster-transfers-card");
          if (isRosterToolbarHeading) {
            const renderedToolbar = renderProfileDataNode(child, budget);
            if (renderedToolbar) section.append(renderedToolbar);
          } else if (title) section.append(createElement("h3", "md3p-data-heading", title));
          const subheading = isRosterToolbarHeading ? null : child.querySelector(":scope > .sub-headline,:scope > .teammates-rating-note");
          const subheadingText = subheading?.textContent.replace(/\s+/g, " ").trim();
          if (subheadingText) section.append(createElement("p", "md3p-data-subheading", subheadingText));
          const actions = isRosterToolbarHeading ? [] : Array.from(child.querySelectorAll("a[href]")).filter((link) => !link.closest("h1,h2,h3")).map((link) => renderProfileDataNode(link, budget)).filter(Boolean);
          if (actions.length) actions.forEach((action) => section.append(action));
        } else {
          const rendered2 = renderProfileDataNode(child, budget);
          if (rendered2) section.append(rendered2);
        }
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
      const galleryBudgetLimit = child.matches(".gallery-grid") ? Math.min(240, budget.remaining) : 0;
      const childBudget = galleryBudgetLimit ? { remaining: galleryBudgetLimit, images: 12, backgroundChecks: budget.backgroundChecks } : budget;
      const rendered = renderProfileDataNode(child, childBudget);
      if (isRosterPanel && section.classList.contains("md3p-roster-transfers-card") && rendered instanceof Element) {
        const text = child.textContent.replace(/\s+/g, " ").trim();
        const eventCount = (text.match(/transfers from|is benched on|parts ways with/gi) || []).length;
        if (eventCount === 1 && text.length <= 480) rendered.classList.add("md3p-roster-transfer-entry");
      }
      if (galleryBudgetLimit) budget.remaining = Math.max(0, budget.remaining - (galleryBudgetLimit - childBudget.remaining));
      if (rendered?.matches?.(".md3p-data-table,.md3p-profile-match-list") || rendered?.querySelector?.(".md3p-data-table,.md3p-profile-match-list")) {
        section.classList.add("md3p-data-card-wide");
      }
      if (rendered) section.append(rendered);
    }
    if (batch.childElementCount) content.append(batch);
    decorateTeamInfoPanel({ sourcePanel, content });
    decoratePlayerInfoPanel({ isPlayerInfoPanel, content, sourcePanel });
    decoratePlayerTeamsPanel({ isPlayerTeamsPanel, content, sourcePanel });
    decoratePlayerAchievementsPanel({ isPlayerAchievementsPanel, content });
    decoratePlayerTrophiesPanel({ isPlayerTrophiesPanel, content });
    decoratePlayerFaceitPanel({ isPlayerFaceitPanel, content });
    if (isStatsPanel) {
      content.querySelectorAll(".md3p-data-card .md3p-data-grid > a.md3p-data-link").forEach((match) => {
        match.classList.add("md3p-recent-match");
        const result = match.lastElementChild;
        if (!result) return;
        result.classList.add("md3p-recent-match-result");
        const resultText = result.textContent.replace(/\s+/g, " ").trim().toLowerCase();
        result.classList.toggle("is-win", /\bwon\b/.test(resultText));
        result.classList.toggle("is-loss", /\blost\b/.test(resultText));
      });
    }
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
