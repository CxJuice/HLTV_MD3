import { createFilterGroup, adoptFilterPanel } from "../../selection/filters.js";
import { createNativeButton } from "../../actions/native-button.js";
import { createSegmentedButton } from "../../selection/segmented-button.js";
import { isHiddenThemeVariant, sourceBackgroundImages } from "./model.js";
import { buildProfileUpcomingEventCard } from "./upcoming-event-card.js";
import { buildProfileMapWinStats } from "./map-win-stats.js";
import { buildProfileMatchTable } from "./match-table.js";
import { buildProfileRosterTimeline } from "./roster-timeline.js";
import { buildProfileTransferHistory } from "./transfer-history.js";
import { pageFrame } from "../../../core/resources.js";
import { pageState } from "../../../core/page-state.js";
import { buildProfileTeamRankingDevelopment } from "./team-ranking-development.js";
import { renderStatsHeatmap } from "./stats-heatmap.js";
import { createElement } from "../../foundation/element.js";
import { buildGenericPlayerOfWeek } from "./generic-player-of-week.js";
import { renderProfileEmbed } from "./embed.js";
import { renderProfileChart } from "./chart.js";
import { rebuildProfileVector } from "./rebuild-profile-vector.js";
import { buildProfileHighlights } from "./highlights.js";
import { buildProfileCalendar } from "./calendar.js";
import { buildTeammates } from "./panels/player-teams-panel.js";
import { buildPlayerTeamHistory } from "./player-team-history.js";
import { buildProfileLiveMatch } from "./live-match.js";
import { preservePlayerSearch, renderProfileButton, renderProfileInput, renderProfileSelect, renderProfileTextarea, createProfileForm } from "./data-controls.js";
import { renderProfileAudio, renderProfileImage, appendProfileBackground } from "./data-media.js";
import { createProfileTable, finishProfileTable } from "./data-table.js";
import { createProfileContainer, decorateProfileContainer, hasProfileContent } from "./data-container.js";
import { buildPlayerMatch, createProfileLink } from "./data-links.js";
import { appendProfileChildren } from "./data-children.js";

export function renderProfileDataNode(source, budget, depth = 0, hiddenAncestor = false) {
  const isTableRoot = source instanceof Element && source.tagName === "TABLE";
  if (!source || budget.remaining <= 0 && !isTableRoot || depth > 12) return null;
  if (!hiddenAncestor && depth === 0 && source instanceof Element) {
    hiddenAncestor = Boolean(source.parentElement?.closest("[hidden],.hidden"));
  }
  if (source.nodeType === Node.TEXT_NODE) {
    if (hiddenAncestor) return null;
    const value = source.nodeValue?.replace(/\s+/g, " ") || "";
    return value ? document.createTextNode(value) : null;
  }
  if (!(source instanceof Element) || hiddenAncestor || source.hidden || source.classList.contains("hidden") || isHiddenThemeVariant(source) || source.getAttribute("aria-hidden") === "true") return null;
  if (source.matches('#scroll-to-top-button') && source.closest('.bc-betting-site-text')) {
    const button = createNativeButton({ className: 'md3b-scroll-top', label: 'Back to top' });
    button.type = 'button';
    button.addEventListener('click', () => window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }));
    return button;
  }
  // Keep vendor rows out of the generic fallback for unrecognized loadout layouts.
  if (source.matches("#skins-loadout :is(.skin-bottom,.skin-site-wrapper,.skin-site-price,.skins-site-logo)")) return null;
  // HLTV splits highlighted terms and even individual spaces into separate spans.
  // Keep the snippet inline and intact instead of paginating its text fragments.
  if (source.matches(".forum-search-snippet") && !source.querySelector("a[href]")) {
    const snippet = createElement("p", "md3p-search-snippet");
    for (const child of source.childNodes) {
      if (child.matches?.(".forum-search-hit")) snippet.append(createElement("mark", "", child.textContent));
      else snippet.append(child.textContent);
    }
    return snippet;
  }
  // A structural wrapper may contain live content alongside other modules.
  // Recognize the live node recursively without dropping its siblings.
  if (source.matches('.currently-playing-wrapper')) {
    const liveMatch = buildProfileLiveMatch(source);
    if (liveMatch) return liveMatch;
  }
  if (source.matches("a.playerpage-matchbox[href]")) {
    const match = buildPlayerMatch(source, budget, depth, renderProfileDataNode);
    if (match) return match;
  }
  // Some profiles wrap the teammate grid inside a profile box.
  if (source.matches(".teammates-grid") && source.querySelector(".teammate")) return buildTeammates(source);
  const teamsBox = source.closest('#teamsBox');
  if (teamsBox) {
    if (source.matches('.profile-box') && source.querySelector('.timeline-wrapper') && !source.querySelector('table.team-breakdown')) return buildPlayerTeamHistory(source);
    if (source.matches('.timeline-wrapper')) return buildPlayerTeamHistory(source);
    if (source.matches('[data-toggle-target="ranking"]') && teamsBox.querySelector('.timeline-wrapper')) return null;
  }
  if (source.matches('.filter-column-con')) {
    const header = source.querySelector(':scope > .filter-column-header');
    const content = header?.nextElementSibling;
    if (header && content) {
      const title = header.childNodes[0]?.textContent.replace(/\s+/g, ' ').trim() || 'Filter';
      const group = createFilterGroup({ title, open: Boolean(content.querySelector('.selected,.active,input:checked')) });
      for (const child of content.childNodes) {
        const rendered = renderProfileDataNode(child, budget, depth + 1, false);
        if (rendered) group.querySelector('.md3-filter-options').append(rendered);
      }
      return group;
    }
  }
  if (source.matches("a.ongoing-event") && source.closest(".upcoming-events-holder")) return buildProfileUpcomingEventCard(source);
  if (source.matches('.travel-calendar') && source.querySelector('.travel-calendar-month')) return buildProfileCalendar(source);
  if (source.matches('.highlighted-stats-box') && source.closest('.teamProfile')) {
    const highlights = buildProfileHighlights(source);
    if (highlights) return highlights;
  }
  if (source.matches("#statsBox .map-statistics")) return buildProfileMapWinStats(source);
  const isRosterSource = Boolean(source.closest("#rosterBox"));
  if (source.matches("table.match-table") && source.closest("#matchesBox")) return buildProfileMatchTable(source);
  if (source.matches(".smartphone-only,.gtSmartphone-only") && getComputedStyle(source).display === "none") return null;
  if (source.matches(".player-timeline")) return buildProfileRosterTimeline(source);
  if (isRosterSource && source.matches(".transfer")) return buildProfileTransferHistory(source);
  if (source.matches('#rosterBox [data-toggle="players-timeline"][data-toggle-value],#rosterBox [data-toggle="transfers-timeline"][data-toggle-value]')) {
    const control = createSegmentedButton({ className: "md3p-data-button md3p-roster-toggle", label: source.textContent.replace(/\s+/g, " ").trim() });
    control.type = "button";
    control.setAttribute("aria-pressed", String(source.classList.contains("data-toggle-selected")));
    control.classList.toggle("is-active", source.classList.contains("data-toggle-selected"));
    control.addEventListener("click", () => {
      source.click();
      pageFrame(() => pageState.activeProfilePanelRefresh?.());
    });
    return control;
  }
  if (source.matches(".relative") && source.closest(".teamProfile") && source.querySelector(":scope > .chart-tabs")) return buildProfileTeamRankingDevelopment(source, budget);
  const bettingTemplate = source.closest(".bc-template.bc-betting-site");
  if (source.closest(".bc-article-blur") && bettingTemplate?.querySelector(".bc-article-not-available-overlay")) return null;
  if (source.matches("span.twitter-typeahead")) {
    const input = source.querySelector("input.player-search-input.tt-input");
    if (input) return preservePlayerSearch(source, input);
  }

  if (budget.remaining > 0) budget.remaining -= 1;
  const tag = source.tagName.toLowerCase();
  if (source.matches(".stats-match-heatmap .heatmap-holder,.stats-match-heatmap .heatmap")) return renderStatsHeatmap(source);
  if (tag === "audio") return renderProfileAudio(source);
  if (["script", "style", "noscript", "source", "video"].includes(tag)) return null;
  if (source.matches("a.playerOfTheWeekContainer")) return buildGenericPlayerOfWeek(source);
  if (tag === "iframe") return renderProfileEmbed(source);
  if (tag === "canvas") return renderProfileChart(source);
  if (tag === "svg") return rebuildProfileVector(source, budget);
  if (tag === "img") return renderProfileImage(source, budget);
  if (tag === "picture") {
    const image = source.querySelector("img");
    return image ? renderProfileDataNode(image, budget, depth + 1, false) : null;
  }
  if (tag === "button") return renderProfileButton(source, budget);
  if (tag === "input") return renderProfileInput(source);
  if (tag === "select") return renderProfileSelect(source);
  if (tag === "textarea") return renderProfileTextarea(source);

  let output;
  let tableContent = null;
  const sourceRole = source.getAttribute("role");
  if (tag === "div" && source.matches(".majorPageStage, .majorPageDay, .stage-tab")) {
    output = createNativeButton({ className: "md3p-data-button md3-major-selector", label: "" });
    output.type = "button";
    output.setAttribute("aria-pressed", source.classList.contains("active") ? "true" : "false");
    output.addEventListener("click", () => {
      source.click();
      budget.onSourceChange?.();
    });
  } else if (tag === "form") {
    output = createProfileForm(source);
  } else if (tag === "a") {
    output = createProfileLink(source, isRosterSource);
    if (!output) return null;
  } else {
    if (tag === "table") ({ output, tableContent } = createProfileTable(source));
    else output = createProfileContainer(source, tag);
    decorateProfileContainer(source, output, budget, isRosterSource, sourceRole);
  }
  budget.decorate?.(source, output);
  const backgroundImages = sourceBackgroundImages(source, budget);
  const childOutput = backgroundImages.length ? appendProfileBackground(output, backgroundImages) : tableContent || output;
  appendProfileChildren(source, childOutput, tag, budget, depth, renderProfileDataNode);

  if (output.matches(".md3p-search-form")) {
    const names = { query: "Search threads and replies", forum: "Forum", scope: "Search scope", sort: "Sort results" };
    for (const field of output.querySelectorAll("input[name],select[name]")) {
      if (Object.hasOwn(names, field.name) && !field.hasAttribute("aria-label")) field.setAttribute("aria-label", names[field.name]);
    }
  }
  if (tableContent) finishProfileTable(source, output, tableContent);
  if (tag === "a" && !output.textContent.trim() && !output.querySelector("img")) {
    const direction = source.matches(".pagination-prev") ? "Previous" : source.matches(".pagination-next") ? "Next" : "";
    output.append(createElement("span", "", source.getAttribute("aria-label") || source.getAttribute("title") || direction || "Open link"));
    if (isRosterSource) output.classList.add("md3p-roster-transfer-action");
  }
  if (!backgroundImages.length && !hasProfileContent(source, output, tag, sourceRole)) return null;
  if (source.matches('a.sidebar-single-line-item')) {
    output.classList.add('md3-filter-option');
    if (source.matches('.selected,.active')) { output.classList.add('is-selected'); output.setAttribute('aria-current', 'page'); }
  }
  if (source.matches('.sidebar-box,.sidebar-con') && source.querySelector('.filter-column-header')) adoptFilterPanel(output);
  return output;
}
