import {createListItem} from "../../collections/list-item.js";
import { createFilterGroup, adoptFilterPanel } from '../../selection/filters.js';
import { createNativeButton } from "../../actions/native-button.js";
import { createSegmentedButton } from "../../selection/segmented-button.js";
import { isHiddenThemeVariant, safeProfileHref, sourceBackgroundImages } from "./model.js";
import { buildProfileUpcomingEventCard } from "./upcoming-event-card.js";
import { buildProfileMapWinStats } from "./map-win-stats.js";
import { buildProfileMatchTable } from "./match-table.js";
import { buildProfileRosterTimeline } from "./roster-timeline.js";
import { buildProfileTransferHistory } from "./transfer-history.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { pageFrame } from "../../../core/resources.js";
import { pageState, preservedTypeaheadPlaceholders } from "../../../core/page-state.js";
import { buildProfileTeamRankingDevelopment } from "./team-ranking-development.js";
import { renderStatsHeatmap } from "./stats-heatmap.js";
import { location } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { buildGenericPlayerOfWeek } from "./generic-player-of-week.js";
import { renderProfileEmbed } from "./embed.js";
import { renderProfileChart } from "./chart.js";
import { rebuildProfileVector } from "./rebuild-profile-vector.js";
import { sourceImage } from "../../../data/source.js";
import { decorateProfileSubnavControl } from "./decorate-profile-subnav-control.js";
import { dataAnchor } from "../../navigation/link.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { createPillAction } from "../../actions/button.js";
import { buildProfileRosterStatsCards } from "./roster-stats-cards.js";
import { buildProfileAchievementCards } from "./achievement-cards.js";
import { buildProfileHighlights } from "./highlights.js";
import { buildProfileCalendar } from "./calendar.js";
import { buildTeammates } from "./panels/player-teams-panel.js";
import { buildPlayerTeamHistory } from './player-team-history.js';
import { buildProfileLiveMatch } from './live-match.js';
// A match can arrive without the surrounding statistics grid (or its heading).
// Read the native fields before the generic renderer discards their classes.
function buildPlayerMatch(source, budget, depth) {
  const href = safeProfileHref(source.getAttribute("href"));
  const text = selector => source.querySelector(selector)?.textContent.replace(/\s+/g, " ").trim() || "";
  const team = source.querySelector(".playerpage-matchbox-team");
  const opponent = text(".playerpage-matchbox-team") || team?.querySelector("img")?.alt;
  const event = text(".playerpage-matchbox-bottom");
  const score = text(".playerpage-match-result");
  const time = text(".playerpage-match-time");
  const date = text(".playerpage-match-date");
  if (!href || !opponent || !(score || time || date)) return null;

  const row = dataAnchor(href, "md3p-data-link md3p-player-match-card md3p-player-fixture");
  row.classList.add(score ? "is-completed" : "is-upcoming");
  if (source.matches(".won-matchbox")) row.classList.add("is-win");
  if (source.matches(".lost-matchbox")) row.classList.add("is-loss");

  const crest = createElement("span", "md3p-fixture-crest");
  for (const img of team.querySelectorAll("img")) {
    const logo = renderProfileDataNode(img, budget, depth + 1);
    if (!logo) continue;
    logo.alt = "";
    logo.addEventListener("error", () => logo.remove(), { once: true });
    crest.append(logo);
    break;
  }
  const copy = createElement("span", "md3p-fixture-copy");
  const name = createElement("span", "md3p-fixture-team");
  name.append(createElement("span", "md3p-fixture-vs", text(".playerpage-vs") || "vs"), " ", opponent);
  copy.append(name);
  if (event) copy.append(createElement("span", "md3p-fixture-event", event));
  const details = createElement("span", "md3p-fixture-meta");
  details.append(createElement("span", "md3p-fixture-value", score || time || date));
  const secondary = score ? text(".playerpage-match-rating") : time && date;
  if (secondary) details.append(createElement("span", "md3p-fixture-detail", secondary));
  row.title = [opponent, event, score || [date, time].filter(Boolean).join(" ")].filter(Boolean).join(" · ");
  row.append(crest, copy, details);
  return row;
}

function renderProfileDataNode(source, budget, depth = 0, hiddenAncestor = false) {
  const isTableRoot = source instanceof Element && source.tagName === "TABLE";
  // Career grids and mobile achievement cards are decorated from rendered rows.
  // Paginating them leaves later entries without cards or badges.
  const completeTableRender = source instanceof Element && (source.tagName === "TABLE" || source.tagName === "TBODY") &&
    Boolean(source.closest('table[data-hltv-md3-complete-render="true"],.playerProfile table.achievement-table,.playerProfile #trophiesBox table,.playerProfile #teamsBox .team-breakdown'));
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
    const match = buildPlayerMatch(source, budget, depth);
    if (match) return match;
  }
  // Some profiles wrap the teammate grid inside a profile box.
  if (source.matches(".teammates-grid") && source.querySelector(".teammate")) return buildTeammates(source);
  if (source.closest('#teamsBox')) {
    if (source.matches('.profile-box') && source.querySelector('.timeline-wrapper') && !source.querySelector('table.team-breakdown')) return buildPlayerTeamHistory(source);
    if (source.matches('.timeline-wrapper')) return buildPlayerTeamHistory(source);
    if (source.matches('[data-toggle-target="ranking"]') && source.closest('#teamsBox').querySelector('.timeline-wrapper')) return null;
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
  if (source.matches("span.twitter-typeahead") && source.querySelector("input.player-search-input.tt-input")) {
    const searchInput = source.querySelector("input.player-search-input.tt-input");
    if (!searchInput.hasAttribute("aria-label")) {
      const playerSide = searchInput.getAttribute("data-is-player1");
      const visibleLabel = source.closest(".player-and-filter")?.querySelector(":scope > span")?.textContent.replace(/\s+/g, " ").trim();
      const fallbackLabel = searchInput.getAttribute("placeholder")?.replace(/\s+/g, " ").trim();
      searchInput.setAttribute(
        "aria-label",
        playerSide === "true" ? "Compare player 1" : playerSide === "false" ? "Compare player 2" : visibleLabel || fallbackLabel || "Search player"
      );
    }
    if (!preservedTypeaheadPlaceholders.has(source)) {
      const placeholder = document.createComment("HLTV MD3 typeahead source position");
      source.before(placeholder);
      preservedTypeaheadPlaceholders.set(source, placeholder);
    }
    source.classList.add("md3p-preserved-typeahead");
    return source;
  }
  if (budget.remaining > 0) budget.remaining -= 1;
  const tag = source.tagName.toLowerCase();
  let isRosterTimelineAxis = false;
  let isRosterTimelineEntry = false;
  let isRosterTimelineNav = false;
  if (isRosterSource && tag !== "table" && tag !== "tbody") {
    const normalizedText = source.textContent.replace(/\s+/g, " ").trim();
    const normalizedAxisText = normalizedText.replace(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?=(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))/gi, "$1 ");
    const monthTokens = normalizedAxisText.match(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi) || [];
    const axisRemainder = normalizedAxisText.replace(/\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi, "").replace(/\b(?:Last year|All time)\b/gi, "").replace(/['’]?\d{2,4}/g, "").replace(/[\s|·,–—-]/g, "");
    isRosterTimelineAxis = monthTokens.length >= 8 && normalizedAxisText.length <= 180 && !/roster timeline|maps played|days in team|transfers from|parts ways with/i.test(axisRemainder);
    if (!isRosterTimelineAxis) {
      const playerLinks = source.querySelectorAll('a[href*="/player/"]');
      isRosterTimelineEntry = playerLinks.length === 1 && /maps played/i.test(normalizedText) && /days in team/i.test(normalizedText);
      isRosterTimelineNav = playerLinks.length >= 5 && playerLinks.length <= 12 && normalizedText.length <= 300 && !/maps played|days in team|transfers from|parts ways with/i.test(normalizedText);
    }
  }
  if (source.matches(".stats-match-heatmap .heatmap-holder,.stats-match-heatmap .heatmap")) return renderStatsHeatmap(source);
  let tableRows = 0;
  let tableImages = 0;
  if (tag === "table" && completeTableRender) {
    source.querySelectorAll("tr, img").forEach((item) => {
      if (item.localName === "tr") tableRows += 1;
      else if (item.localName === "img") tableImages += 1;
    });
  }
  const tableBudget = tag === "table" ? completeTableRender ? {
    remaining: Math.max(1200, Math.min(12e3, tableRows * 30)),
    images: Math.max(48, Math.min(256, tableImages)),
    backgroundChecks: Math.max(32, budget.backgroundChecks || 0)
  } : { remaining: 1200, images: 256, backgroundChecks: Math.max(32, budget.backgroundChecks || 0) } : budget;
  if (tag === "audio") {
    const rawSource = source.currentSrc || source.getAttribute("src") || source.querySelector("source[src]")?.getAttribute("src");
    let mediaUrl;
    try {
      mediaUrl = new URL(rawSource, location.href);
    } catch (_) {
      return null;
    }
    const host = mediaUrl.hostname.toLowerCase();
    const trustedHost = host === location.hostname.toLowerCase() || host.endsWith("." + location.hostname.toLowerCase()) || host === "hltv.org" || host.endsWith(".hltv.org");
    if (mediaUrl.protocol !== "https:" || !trustedHost) return null;
    const audio = createElement("audio", "md3p-data-audio");
    audio.src = mediaUrl.href;
    audio.controls = true;
    audio.preload = "none";
    audio.setAttribute("aria-label", "Player pronunciation audio");
    return audio;
  }
  if (["script", "style", "noscript", "source", "video"].includes(tag)) return null;
  if (source.matches("a.playerOfTheWeekContainer")) return buildGenericPlayerOfWeek(source);
  if (tag === "iframe") return renderProfileEmbed(source);
  if (tag === "canvas") return renderProfileChart(source);
  if (tag === "svg") return rebuildProfileVector(source, budget);
  if (tag === "img") {
    const darkTheme = document.documentElement.dataset.hltvMd3Theme === "dark";
    if (source.classList.contains("night-only") && !darkTheme || source.classList.contains("day-only") && darkTheme) return null;
    if (budget.images <= 0) return null;
    const displayWidth = Number.parseInt(source.getAttribute("width") || source.getAttribute("data-width") || "", 10) || 0;
    const displayHeight = Number.parseInt(source.getAttribute("height") || source.getAttribute("data-height") || "", 10) || 0;
    const inferredLogoWidth = !displayWidth && source.naturalWidth > 0 && source.naturalWidth <= 128 ? source.naturalWidth : 0;
    const requestedWidth = displayWidth || inferredLogoWidth;
    const data = sourceImage(source, null, requestedWidth ? Math.min(360, Math.max(48, requestedWidth)) : 180);
    if (!data) return null;
    budget.images -= 1;
    const image = createElement("img", "md3p-data-image");
    if (source.matches(".trophy-mvp-badge")) image.classList.add("md3p-trophy-mvp-badge");
    image.src = data.src;
    image.alt = data.alt || (source.closest(".gallery-grid") ? "Player gallery photo" : "");
    image.loading = "lazy";
    image.decoding = "async";
    if (source.matches(".teamImg,.team-logo,.teamlogo,.teamlogo-img,.team-logo-img") || source.closest(".team-logo,.teamlogo,.team-logo-container,.transfer-team-container,.rank,.col-box.rank") || /team.?logo/i.test(data.src)) image.classList.add("md3p-data-team-logo");
    if (displayWidth > 0 && displayHeight > 0 && displayWidth <= 128 && displayHeight <= 128) {
      image.classList.add("md3p-data-small-image");
      image.width = displayWidth;
      image.height = displayHeight;
      image.style.width = displayWidth + "px";
      image.style.height = displayHeight + "px";
      image.style.maxWidth = "100%";
      image.style.maxHeight = "128px";
      image.style.objectFit = "contain";
    }
    return image;
  }
  if (tag === "picture") {
    const image = source.querySelector("img");
    return image ? renderProfileDataNode(image, budget, depth + 1, false) : null;
  }
  if (tag === "button") {
    if (source.getAttribute("aria-haspopup") === "listbox") {
      const sourceOptions = Array.from(source.parentElement?.querySelectorAll('[role="listbox"] [role="option"]') || []);
      if (sourceOptions.length) {
        const select = createNativeControl({ tag: "select", className: "md3p-data-select md3p-data-listbox", label: void 0 });
        const accessibleName = source.getAttribute("aria-label") || source.textContent.replace(/\s+/g, " ").trim();
        if (accessibleName) select.setAttribute("aria-label", accessibleName);
        sourceOptions.forEach((sourceOption, index) => {
          const value = sourceOption.getAttribute("data-value") || String(index);
          const option = createNativeControl({ tag: "option", className: "", label: sourceOption.textContent.replace(/\s+/g, " ").trim() });
          option.value = value;
          option.selected = sourceOption.getAttribute("aria-selected") === "true" || sourceOption.classList.contains("selected");
          option.disabled = sourceOption.getAttribute("aria-disabled") === "true";
          select.append(option);
        });
        select.addEventListener("change", () => {
          const sourceOption = sourceOptions.find((option, index) => (option.getAttribute("data-value") || String(index)) === select.value);
          sourceOption?.click();
        });
        return select;
      }
    }
    const isCarouselPrevious = source.hasAttribute("data-carousel-slider-previous");
    const isCarouselNext = source.hasAttribute("data-carousel-slider-next");
    if ((isCarouselPrevious || isCarouselNext) && source.closest(".travel-calendar-carousel")) return null;
    const buttonText = source.textContent.replace(/\s+/g, " ").trim();
    const accessibleLabel = source.getAttribute("aria-label") || source.title || (isCarouselPrevious ? "Previous events" : isCarouselNext ? "Next events" : "");
    const visibleLabel = buttonText || (isCarouselPrevious ? "‹" : isCarouselNext ? "›" : accessibleLabel || "Open");
    const button = createNativeButton({ className: "md3p-data-button" + (isCarouselPrevious || isCarouselNext ? " md3p-carousel-arrow" : ""), label: visibleLabel });
    button.type = "button";
    if (accessibleLabel) button.setAttribute("aria-label", accessibleLabel);
    decorateProfileSubnavControl(source, button);
    button.addEventListener("click", () => {
      source.click();
      budget.onSourceChange?.();
    });
    return button;
  }
  if (tag === "input" && ["checkbox", "radio"].includes(source.type)) {
    const label = createElement("label", "md3p-data-check");
    const input = createNativeControl({ tag: "input", className: "", label: void 0 });
    input.type = source.type;
    input.checked = source.checked;
    input.addEventListener("change", () => source.click());
    label.append(input, createElement("span", "", source.getAttribute("aria-label") || source.closest("label")?.textContent || source.parentElement?.textContent || "Filter"));
    return label;
  }
  if (tag === "select") {
    const select = createNativeControl({ tag: "select", className: "md3p-data-select", label: void 0 });
    select.multiple = source.multiple;
    select.size = source.size;
    select.name = source.name;
    select.required = source.required;
    select.disabled = source.disabled;
    const label = source.getAttribute("aria-label") || source.labels?.[0]?.textContent?.replace(/\s+/g, " ").trim();
    if (label) select.setAttribute("aria-label", label);
    Array.from(source.options).forEach((option) => {
      const rendered = createNativeControl({ tag: "option", className: "", label: option.textContent.trim() });
      rendered.value = option.value;
      rendered.selected = option.selected;
      rendered.disabled = option.disabled;
      select.append(rendered);
    });
    select.addEventListener("change", () => {
      if (source.multiple) {
        Array.from(source.options).forEach((option, index) => {
          option.selected = Boolean(select.options[index]?.selected);
        });
      } else source.value = select.value;
      source.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return select;
  }
  if (tag === "input") {
    const type = (source.type || "text").toLowerCase();
    if (type === "hidden") return null;
    if (type === "file") {
      const button = createNativeButton({ className: "md3p-data-button md3p-data-file-button", label: source.files?.[0]?.name || source.getAttribute("aria-label") || source.getAttribute("placeholder") || "Choose file" });
      button.type = "button";
      button.addEventListener("click", () => source.click());
      source.addEventListener("change", () => {
        button.textContent = source.files?.[0]?.name || "Choose file";
      });
      return button;
    }
    if (["submit", "reset", "button", "image"].includes(type)) {
      const button = createNativeButton({ className: "md3p-data-button", label: source.value || source.getAttribute("aria-label") || "Continue" });
      if (type === "submit" && source.form?.matches(".forum-search-form")) {
        button.type = "submit";
        return button;
      }
      button.type = "button";
      button.addEventListener("click", () => source.click());
      return button;
    }
    const safeTypes = /* @__PURE__ */ new Set(["text", "search", "email", "url", "tel", "number", "date", "month", "week", "time", "datetime-local", "password", "range", "color"]);
    const control = createNativeControl({ tag: "input", className: "md3p-data-input", label: void 0 });
    control.type = safeTypes.has(type) ? type : "text";
    control.value = source.value;
    ["placeholder", "min", "max", "step", "minlength", "maxlength", "autocomplete", "inputmode", "name"].forEach((attribute) => {
      if (source.hasAttribute(attribute)) control.setAttribute(attribute, source.getAttribute(attribute));
    });
    if (source.required) control.required = true;
    if (source.disabled) control.disabled = true;
    const label = source.getAttribute("aria-label") || source.labels?.[0]?.textContent?.replace(/\s+/g, " ").trim();
    if (label) control.setAttribute("aria-label", label);
    const syncValue = (eventName) => {
      source.value = control.value;
      source.dispatchEvent(new Event(eventName, { bubbles: true }));
    };
    control.addEventListener("input", () => syncValue("input"));
    control.addEventListener("change", () => syncValue("change"));
    return control;
  }
  if (tag === "textarea") {
    const control = createNativeControl({ tag: "textarea", className: "md3p-data-input", label: source.value });
    control.value = source.value;
    if (source.hasAttribute("placeholder")) control.setAttribute("placeholder", source.getAttribute("placeholder"));
    if (source.maxLength >= 0) control.maxLength = source.maxLength;
    if (source.required) control.required = true;
    const label = source.getAttribute("aria-label") || source.labels?.[0]?.textContent?.replace(/\s+/g, " ").trim();
    if (label) control.setAttribute("aria-label", label);
    const syncValue = (eventName) => {
      source.value = control.value;
      source.dispatchEvent(new Event(eventName, { bubbles: true }));
    };
    control.addEventListener("input", () => syncValue("input"));
    control.addEventListener("change", () => syncValue("change"));
    return control;
  }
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
    output = createElement("form", "md3p-data-form");
    if (source.matches(".forum-search-form")) {
      output.classList.add("md3p-search-form");
      output.action = source.getAttribute("action") || "/forums/search";
    }
    output.method = source.method || "get";
    output.addEventListener("submit", (event) => {
      event.preventDefault();
      if (typeof source.requestSubmit === "function") source.requestSubmit();
      else HTMLFormElement.prototype.submit.call(source);
    });
  } else if (tag === "a") {
    // An inactive chevron without an href must not turn into a self-link.
    if (source.matches(".pagination-prev,.pagination-next") && !source.getAttribute("href")) return null;
    // Older editorial content still points to the retired /ranking landing page.
    const href = source.origin === 'https://www.hltv.org' && source.pathname === '/ranking'
      ? '/ranking/teams' + source.search + source.hash
      : safeProfileHref(source.getAttribute("href"));
    const className = source.matches(".sticker-container") ? "md3p-data-link md3p-sticker-card" : "md3p-data-link";
    output = href ? dataAnchor(href, className) : createElement("span", "md3p-data-inline");
    if (isRosterSource && /^(?:open\s+link)$/i.test(source.getAttribute("aria-label") || source.getAttribute("title") || "")) {
      output.classList.add("md3p-roster-transfer-action");
    }
    decorateProfileSubnavControl(source, output);
    if (source.matches(".calendar-day")) output.classList.add("md3p-team-calendar-day");
    if (source.matches(".calendar-day.calendar-blank")) output.classList.add("is-empty");
    if (source.matches(".md3p-source-event-team-list")) output.classList.add("md3p-event-team-list");
    if (isRosterTimelineAxis) output.classList.add("md3p-roster-timeline-axis");
    if (isRosterTimelineEntry) output.classList.add("md3p-roster-timeline-entry");
    if (isRosterTimelineNav) output.classList.add("md3p-roster-timeline-nav");
    if (source.matches(".brainbriefing-block-heading")) output.classList.add("md3p-team-briefing-item-heading");
    if (source.matches(".subTab-newsArticle")) output.classList.add("md3p-team-news-item");
    if (source.matches('.moreButton,.moreButton-container > a')) output.classList.add('md3p-section-action');
    if (href && source.getAttribute("target") === "_blank") output.rel = "noopener noreferrer";
  } else {
    const safeTag = ["br", "hr", "span", "p", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "blockquote", "ul", "ol", "li", "figure", "figcaption", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "time", "small", "dl", "dt", "dd", "label", "fieldset", "legend", "details", "summary"].includes(tag) ? tag : "div";
    const kind = source.matches(".columns, .g-grid, .playersBox-wrapper, .team-gallery, .gallery-grid, .stickers-wrap, .map-statistics, .highlighted-stats-box, .player-summary-stat-box, .quick-links-grid, .quick-links-categories, .newest-releases-row, .skins-main, .carousel-slider-elements, .popular-items-slider-slider, .calendar-months") ? " md3p-data-grid" : source.matches(".standard-box, .placement, .playerpage-matchbox") ? " md3p-data-surface" : "";
    if (tag === "table") {
      output = createElement("div", "md3p-data-node md3p-data-table md3p-data-table-wrap");
      output.setAttribute("role", "region");
      output.setAttribute("aria-label", source.getAttribute("aria-label") || source.querySelector(":scope > caption")?.textContent?.replace(/\s+/g, " ").trim() || "Scrollable data table");
      output.tabIndex = 0;
      tableContent = createTable({ className: "md3p-data-semantic-table" });
      if (source.matches("#rosterBox .coach-table")) {
        tableContent.classList.add("md3p-roster-table-coach");
        output.setAttribute("aria-label", "Coach statistics");
        output.classList.add("md3p-roster-stats-component");
      } else if (source.matches("#rosterBox .players-table")) {
        tableContent.classList.add("md3p-roster-table-players");
        output.setAttribute("aria-label", "Player statistics");
        output.classList.add("md3p-roster-stats-component");
      } else if (source.matches("#achievementBox .achievement-table, #achievementsBox .achievement-table")) {
        tableContent.classList.add("md3p-achievement-table");
        output.classList.add("md3p-achievement-table-component");
        const achievementType = source.closest("#lanAchievement") ? "LAN" : "Major";
        output.setAttribute("aria-label", `${achievementType} achievement results`);
      }
      if (source.hasAttribute("aria-label")) tableContent.setAttribute("aria-label", source.getAttribute("aria-label"));
      output.append(tableContent);
    } else output = createElement(safeTag, "md3p-data-node md3p-data-" + safeTag + kind);
    if (budget.sections && source.id && source.matches("h2,h3,h4")) {
      output.id = "md3doc-" + source.id;
      output.tabIndex = -1;
      budget.sections.set("#" + source.id, output);
    }
    if (source.matches(".playerProfile .achievement-table td.placement-cell")) {
      const medal = ["gold", "silver", "bronze"].find(name => source.classList.contains(name));
      if (medal) output.dataset.medal = medal;
    }
    if (source.closest("#coachInfoBox .playerpage-container")) {
      if (source.matches(".playerpage-container")) output.classList.add("md3p-coach-stats");
      if (source.matches(".player-stat")) output.classList.add("md3p-coach-stat");
      if (source.matches(".player-stat-right")) output.classList.add("md3p-coach-stat-value");
      if (source.matches(".player-stat-of")) output.classList.add("md3p-coach-stat-note");
    }
    if (source.matches(".stats-matches")) output.classList.add("md3p-player-overview");
    if (source.matches(".profile-column") && source.querySelector(".playerpage-matchbox")) output.classList.add("md3p-player-matches-card");
    if (source.matches(".headline-with-action") && source.closest(".stats-matches")) output.classList.add("md3p-player-overview-header");
    if (source.matches(".gallery-grid")) output.classList.add("md3p-data-gallery");
    if (source.classList.contains("regional-rank-region")) output.classList.add("md3-region-label");
    if (source.matches(".forum-search-result")) output.classList.add("md3p-search-result");
    if (source.matches(".forum-search-result-head")) output.classList.add("md3p-search-head");
    if (source.matches(".forum-search-meta")) output.classList.add("md3p-search-meta");
    if (source.matches(".forum-search .pagination-component")) output.classList.add("md3p-search-pages");
    if (isRosterSource && source.matches(".teamCoach-wrapper,.playersBox-wrapper")) {
      output.classList.remove("md3p-data-grid");
      output.classList.add("md3p-roster-table-wrapper");
    }
    if (source.matches(".stickers-wrap")) output.classList.add("md3p-sticker-grid");
    if (source.matches(".brainbriefing")) output.classList.add("md3p-team-briefing-content");
    if (source.matches(".brainbriefing-header")) output.classList.add("md3p-team-briefing-header");
    if (source.matches(".brainbriefing-items")) output.classList.add("md3p-team-briefing-items");
    if (source.matches(".brainbriefing-block")) output.classList.add("md3p-team-briefing-item");
    if (source.matches(".brainbriefing-block-heading")) output.classList.add("md3p-team-briefing-item-heading");
    if (source.matches(".brainbriefing-block-items")) output.classList.add("md3p-team-briefing-notes");
    if (source.matches(".sub-navigation")) {
      output.classList.add("md3p-profile-subnav");
      const visibleSubnavItems = Array.from(source.children).filter((item) => !item.hidden && !item.classList.contains("hidden"));
      output.style.setProperty("--md3-profile-subnav-count", String(Math.max(1, visibleSubnavItems.length)));
    }
    if (source.matches(".flex-justify,.profile-section-header")) output.classList.add("md3p-profile-toolbar");
    if (source.matches(".calendar-month,.calendar-month-wrapper")) output.classList.add("md3p-team-calendar-month");
    if (source.matches(".calendar-months")) output.classList.add("md3p-team-calendar-month-grid");
    if (source.matches(".upcoming-events-holder")) output.classList.add("md3p-upcoming-event-grid");
    if (source.matches(".calendar-days,.calendar-weekdays")) output.classList.add("md3p-team-calendar-weekdays");
    if (source.matches(".calendar-dates")) output.classList.add("md3p-team-calendar-dates");
    if (source.matches(".calendar-day")) output.classList.add("md3p-team-calendar-day");
    if (source.matches(".calendar-day.calendar-blank")) output.classList.add("is-empty");
    if (source.matches(".md3p-source-event-team-list")) output.classList.add("md3p-event-team-list");
    if (sourceRole && ["button", "option", "listbox", "group", "status", "note", "img", "columnheader", "tab"].includes(sourceRole)) output.setAttribute("role", sourceRole);
    ["aria-selected", "aria-checked", "aria-expanded", "aria-label", "aria-current", "aria-disabled", "aria-controls", "aria-haspopup"].forEach((attribute) => {
      if (source.hasAttribute(attribute)) output.setAttribute(attribute, source.getAttribute(attribute));
    });
    if (source.matches(".sub-navigation")) output.setAttribute("role", "tablist");
    decorateProfileSubnavControl(source, output);
    if (["button", "option", "columnheader", "tab"].includes(sourceRole) || source.matches("[data-value]") && /(?:option|dropdown-option)/i.test(String(source.className))) {
      output.tabIndex = source.hasAttribute("tabindex") ? source.tabIndex : 0;
      output.addEventListener("click", () => source.click());
      output.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          source.click();
        }
      });
    }
  }
  budget.decorate?.(source, output);
  const backgroundImages = sourceBackgroundImages(source, budget);
  let childOutput = tableContent || output;
  if (backgroundImages.length) {
    output.classList.add("md3p-data-background-host");
    const layer = createElement("span", "md3p-data-background-layer");
    layer.setAttribute("aria-hidden", "true");
    backgroundImages.forEach((src) => {
      const image = createElement("img", "md3p-data-background-image");
      image.src = src;
      image.alt = "";
      image.loading = "lazy";
      image.decoding = "async";
      image.setAttribute("aria-hidden", "true");
      layer.append(image);
    });
    childOutput = createElement("div", "md3p-data-background-content");
    output.append(layer, childOutput);
  }
  const childNodes = Array.from(source.childNodes);
  const limit = completeTableRender && (tag === "table" || tag === "tbody") ? Number.MAX_SAFE_INTEGER : tag === "table" || tag === "tbody" ? 42 : tag === "ul" || tag === "ol" ? 32 : 70;
  let childCursor = 0;
  const appendChildBatch = (batchBudget, batchLimit = limit) => {
    batchBudget.onSourceChange ??= budget.onSourceChange;
    batchBudget.decorate ??= budget.decorate;
    let processed = 0;
    while (childCursor < childNodes.length && processed < batchLimit && batchBudget.remaining > 0) {
      const child = childNodes[childCursor++];
      processed += 1;
      const rendered = renderProfileDataNode(child, batchBudget, depth + 1, false);
      if (rendered) childOutput.append(rendered);
    }
    if (childCursor >= childNodes.length) return;
    const more = createPillAction({ label: "Show more items (" + (childNodes.length - childCursor) + ")", className: "md3p-data-more", primary: false, compact: false });
    more.type = "button";
    more.setAttribute("aria-label", "Show more items");
    more.addEventListener("click", () => {
      const placeholder = more.closest(".md3p-data-more-row,.md3p-data-more-item") || more;
      placeholder.remove();
      appendChildBatch({ remaining: 1200, images: 96, backgroundChecks: 64 });
    }, { once: true });
    if (tag === "ul" || tag === "ol") {
      const item = createListItem({className:"md3p-data-more-item",label:undefined});
      item.append(more);
      childOutput.append(item);
    } else if (tag === "tbody" || tag === "table") {
      const row = createElement("tr", "md3p-data-more-row");
      const cell = createTableCell({ tag: "td", className: "md3p-data-more-cell", label: void 0 });
      cell.colSpan = 99;
      cell.append(more);
      row.append(cell);
      if (tag === "table") {
        let body = childOutput.querySelector("tbody");
        if (!body) {
          body = createElement("tbody");
          childOutput.append(body);
        }
        body.append(row);
      } else childOutput.append(row);
    } else if (tag !== "a" && tag !== "label" && tag !== "summary") childOutput.append(more);
  };
  appendChildBatch(tableBudget, budget.sections || tag === "a" || tag === "label" || tag === "summary" ? childNodes.length : limit);
  if (output.matches(".md3p-search-form")) {
    const names = { query: "Search threads and replies", forum: "Forum", scope: "Search scope", sort: "Sort results" };
    for (const field of output.querySelectorAll("input[name],select[name]")) {
      if (Object.hasOwn(names, field.name) && !field.hasAttribute("aria-label")) field.setAttribute("aria-label", names[field.name]);
    }
  }
  if (tableContent?.classList.contains("md3p-achievement-table")) {
    const statsHeader = tableContent.querySelector("thead tr")?.cells?.[2];
    if (statsHeader) {
      if (!statsHeader.textContent.trim()) statsHeader.textContent = "Stats";
      statsHeader.scope = "col";
    }
  }
  if (tableContent?.classList.contains("md3p-roster-table-coach") || tableContent?.classList.contains("md3p-roster-table-players")) {
    const cards = buildProfileRosterStatsCards(source);
    if (cards) output.append(cards);
  } else if (tableContent?.classList.contains("md3p-achievement-table")) {
    const cards = buildProfileAchievementCards(source, tableContent);
    if (cards) output.append(cards);
  }
  if (tag === "a" && !output.textContent.trim() && !output.querySelector("img")) {
    const direction = source.matches(".pagination-prev") ? "Previous" : source.matches(".pagination-next") ? "Next" : "";
    output.append(createElement("span", "", source.getAttribute("aria-label") || source.getAttribute("title") || direction || "Open link"));
    if (isRosterSource) output.classList.add("md3p-roster-transfer-action");
  }
  const hasVisibleContent = Boolean(
    output.textContent.replace(/\s+/g, " ").trim() || output.querySelector("a[href],img,table,button,input,select,textarea,iframe,video,canvas,svg,details,form") || backgroundImages.length || ["br", "hr"].includes(tag) || tag === "th" && source.matches("#achievementsBox table.achievement-table th:nth-child(3)") || source.getAttribute("aria-label") || source.getAttribute("title") || ["button", "option", "listbox", "group", "status", "note", "img", "columnheader", "tab"].includes(sourceRole)
  );
  if (!hasVisibleContent) return null;
  if (source.matches('a.sidebar-single-line-item')) {
    output.classList.add('md3-filter-option');
    if (source.matches('.selected,.active')) { output.classList.add('is-selected'); output.setAttribute('aria-current', 'page'); }
  }
  if (source.matches('.sidebar-box,.sidebar-con') && source.querySelector('.filter-column-header')) adoptFilterPanel(output);
  return output;
}
export {
  renderProfileDataNode
};
