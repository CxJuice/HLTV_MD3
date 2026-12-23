import { pageState } from "../core/page-state.js";
import { createElement } from "../components/foundation/element.js";
import { buildMatchesEventNav } from "../components/hltv/matches/event-nav.js";
import { buildMatchesCalendarCard } from "../components/hltv/matches/calendar-card.js";
import { buildMatchesSortControls } from "../components/hltv/matches/sort-controls.js";
import { pageTimeout, PageResizeObserver, pageListen, pageFrame } from "../core/resources.js";
import { buildMatchesFilters } from "../components/hltv/matches/filters.js";
import { sourceText } from "../data/source.js";
import { isEventMatchesRoute } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { buildMatchesToolbar } from "../components/hltv/matches/toolbar.js";
import { buildMatchesSchedule } from "../components/hltv/matches/schedule.js";
import { installMatchesStyles } from "../components/hltv/matches/styles.js";
import { syncMatchFilterCopies } from "../components/hltv/matches/sync-match-filter-copies.js";
import { installMatchesLiveUpdates } from "../components/hltv/matches/live-updates.js";
function rebuildMatchesPage(source = document.querySelector(".matches-v4"), grid = document.querySelector(".colCon")) {
  const sourceSidebar = source?.querySelector(".matches-sidebar-wrapper");
  const sourceCalendar = sourceSidebar?.querySelector(".calendar-container");
  const sourceFilters = sourceSidebar?.querySelector(".matches-sidebar-filter-wrapper");
  const quickFilters = source?.querySelector(".matches-quick-filters");
  if (!grid || !source || grid.querySelector("#hltv-md3-matches-root")) return;
  const root = createElement("main", "md3-matches-root");
  root.id = "hltv-md3-matches-root";
  root.setAttribute("aria-label", "Counter-Strike matches");
  const eventNav = grid.isConnected && buildMatchesEventNav(source);
  if (eventNav) root.append(eventNav);
  const layout = createElement("div", "md3m-layout");
  const sidebar = createElement("aside", "md3m-sidebar");
  sidebar.setAttribute("aria-label", "Match calendar and filters");
  const requestedDay = new URL(location.href).searchParams.get("selectedDate");
  if (/^\d{4}-\d\d-\d\d$/.test(requestedDay || "")) pageState.selectedMatchDateRange = { start: requestedDay, end: requestedDay };
  const calendarCard = sourceCalendar ? buildMatchesCalendarCard(source) : null;
  if (calendarCard) sidebar.append(calendarCard);
  const sortControls = quickFilters ? buildMatchesSortControls(quickFilters, () => pageTimeout(queueRefresh, 80)) : null;
  if (sourceFilters) sidebar.append(buildMatchesFilters(sourceFilters, sortControls));
  const main = createElement("div", "md3m-main");
  const toolbar = createElement("header", "md3m-toolbar");
  const eventName = sourceText(source, [".event-hub .featured-playoff-match-name"]);
  const eventPageTitle = isEventMatchesRoute(location.pathname) && eventName ? eventName + " matches" : "";
  toolbar.append(createElement(isEventMatchesRoute(location.pathname) ? "h2" : "h1", eventPageTitle ? "md3m-page-title" : "md3m-page-title md3m-visually-hidden", eventPageTitle || "Counter-Strike matches"));
  toolbar.classList.toggle("md3m-toolbar-controls-only", !eventPageTitle);
  if (sortControls && !sourceFilters) {
    if (!sortControls.querySelector(".md3m-sort-button")) sortControls.querySelector(".md3m-sort-control")?.remove();
    toolbar.append(sortControls);
  }
  main.append(toolbar);
  if (sidebar.childElementCount) {
    layout.classList.add("has-sidebar");
    layout.append(buildMatchesToolbar(sidebar, Boolean(calendarCard), Boolean(sourceFilters)), sidebar);
  }
  layout.append(main);
  root.append(layout);
  grid.classList.add("md3-matches-mounted");
  grid.append(root);
  main.append(buildMatchesSchedule(source));
  installMatchesStyles();
  const syncMainHeightToCalendar = () => {
    const sidebarBounds = sidebar.getBoundingClientRect();
    const mainBounds = main.getBoundingClientRect();
    const sideBySide = sidebarBounds.width > 0 && Math.abs(sidebarBounds.top - mainBounds.top) <= 2;
    const height = calendarCard && sideBySide ? Math.ceil(calendarCard.getBoundingClientRect().height) : 0;
    sidebar.classList.toggle("md3m-side-by-side", sideBySide);
    if (!calendarCard || !sideBySide) {
      main.style.removeProperty("--md3m-calendar-min-height");
      return;
    }
    main.style.setProperty("--md3m-calendar-min-height", height + "px");
  };
  if (typeof ResizeObserver === "function") {
    root.md3mCalendarHeightObserver = new PageResizeObserver(syncMainHeightToCalendar);
    if (calendarCard) root.md3mCalendarHeightObserver.observe(calendarCard);
    root.md3mCalendarHeightObserver.observe(main);
    root.md3mCalendarHeightObserver.observe(layout);
  } else {
    syncMainHeightToCalendar();
    pageListen(window, "resize", syncMainHeightToCalendar, { passive: true });
  }
  const queueRefresh = () => pageFrame(() => {
    if (!layout.isConnected) return;
    const current = layout.querySelector(".md3m-schedule");
    if (current) current.replaceWith(buildMatchesSchedule(source));
  });
  root.querySelectorAll(".md3m-checkbox").forEach((input) => input.addEventListener("change", () => {
    const original = sourceSidebar?.querySelector("#" + CSS.escape(input.dataset.sourceFilterId || ""));
    input.classList.toggle("is-checked", input.checked);
    if (original && original.checked !== input.checked) original.click();
    pageTimeout(() => {
      syncMatchFilterCopies(root.querySelector(".md3m-filter-card"), source);
      queueRefresh();
    }, 80);
  }));
  root.querySelectorAll(".md3m-clear-all,.md3m-filter-clear").forEach((button) => button.addEventListener("click", () => pageTimeout(queueRefresh, 80)));
  root.querySelectorAll("[matches-sort-by-toggle]").forEach((toggle) => toggle.addEventListener("click", () => pageTimeout(queueRefresh, 80)));
  if (grid.isConnected) installMatchesLiveUpdates(source, layout);
}
export {
  rebuildMatchesPage
};
