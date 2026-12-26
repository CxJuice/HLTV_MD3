import { createElement } from "../../foundation/element.js";
import { decorateProfileSubnavControl } from "./decorate-profile-subnav-control.js";

const supportedRoles = new Set(["button", "option", "listbox", "group", "status", "note", "img", "columnheader", "tab"]);
const safeTags = new Set(["br", "hr", "span", "p", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "blockquote", "ul", "ol", "li", "figure", "figcaption", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "time", "small", "dl", "dt", "dd", "label", "fieldset", "legend", "details", "summary"]);

export function createProfileContainer(source, tag) {
  const safeTag = safeTags.has(tag) ? tag : "div";
  const kind = source.matches(".columns, .g-grid, .playersBox-wrapper, .team-gallery, .gallery-grid, .stickers-wrap, .map-statistics, .highlighted-stats-box, .player-summary-stat-box, .quick-links-grid, .quick-links-categories, .newest-releases-row, .skins-main, .carousel-slider-elements, .popular-items-slider-slider, .calendar-months") ? " md3p-data-grid" : source.matches(".standard-box, .placement, .playerpage-matchbox") ? " md3p-data-surface" : "";
  return createElement(safeTag, "md3p-data-node md3p-data-" + safeTag + kind);
}

export function decorateProfileContainer(source, output, budget, isRosterSource, sourceRole) {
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
  if (sourceRole && supportedRoles.has(sourceRole)) output.setAttribute("role", sourceRole);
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

export function hasProfileContent(source, output, tag, sourceRole) {
  return Boolean(
    output.textContent.trim() ||
    output.querySelector("a[href],img,table,button,input,select,textarea,iframe,video,canvas,svg,details,form") ||
    tag === "br" || tag === "hr" ||
    tag === "th" && source.matches("#achievementsBox table.achievement-table th:nth-child(3)") ||
    source.getAttribute("aria-label") || source.getAttribute("title") || supportedRoles.has(sourceRole)
  );
}
