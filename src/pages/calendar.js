import { createStatus } from "../components/communication/status.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { buildCalendarMonth } from "../components/hltv/calendar/month.js";
import { pageClearTimeout, pageTimeout } from "../core/resources.js";
import { calendarState } from "../components/hltv/calendar/state.js";
import { normalizeRoutePath } from "../core/routes.js";
import { commitStartupPageRender } from "../core/startup.js";
import { location } from "../core/navigation.js";
import { sourceText } from "../data/source.js";
import { createElement } from "../components/foundation/element.js";

import { createPillAction } from "../components/actions/button.js";
import { installCalendarStyles } from "../components/hltv/calendar/styles.js";

function queueCalendarRefresh(focusKind = "") {
  pageClearTimeout(calendarState.calendarRefreshTimer);
  const route = normalizeRoutePath(location.pathname);
  calendarState.calendarRefreshTimer = pageTimeout(() => {
    calendarState.calendarRefreshTimer = 0;
    if (normalizeRoutePath(location.pathname) !== route) return;
    const previousRoot = document.getElementById("hltv-md3-calendar-root");
    if (!previousRoot) return;
    const columns = previousRoot.closest(".colCon");
    const scroll = [window.scrollX, window.scrollY];
    previousRoot.remove();
    columns?.classList.remove("md3-calendar-mounted");
    rebuildCalendarContent();
    commitStartupPageRender();
    const nextRoot = document.getElementById("hltv-md3-calendar-root");
    const activeRegion = document.querySelector("#calendar-region-selector [data-region].active")?.getAttribute("data-region");
    const nextControl = focusKind === "region" && activeRegion ? Array.from(nextRoot?.querySelectorAll("[data-region]") || []).find((button) => button.dataset.region === activeRegion) : focusKind === "more" ? nextRoot?.querySelector("[data-calendar-more]") : null;
    nextControl?.focus({ preventScroll: true });
    window.scrollTo(scroll[0], scroll[1]);
  }, 220);
}

function rebuildCalendarContent() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .calendar-page");
  if (!columns || !source || columns.querySelector("#hltv-md3-calendar-root")) return;
  installCalendarStyles();
  const root = createElement("main", "md3cal-root");
  root.id = "hltv-md3-calendar-root";
  root.dataset.hltvMd3Route = "/calendar";
  root.setAttribute("aria-label", "Counter-Strike top tier calendar");
  const heading = createElement("header", "md3cal-header");
  heading.append(createElement("p", "md3cal-kicker", "Events"), createElement("h1", "md3cal-title", sourceText(source, [".calendar-header h1"]) || "Counter-Strike Top Tier Calendar"));
  const regionSource = source.querySelector("#calendar-region-selector");
  const activeRegion = regionSource?.querySelector("[data-region].active")?.getAttribute("data-region") || "region-all";
  if (regionSource) {
    const regionNav = createElement("nav", "md3cal-regions");
    regionNav.setAttribute("aria-label", "Filter events by region");
    Array.from(regionSource.querySelectorAll("[data-region]")).forEach((sourceButton) => {
      const region = sourceButton.getAttribute("data-region") || "region-all";
      const button = createNativeButton({ className: "md3cal-region", label: sourceText(sourceButton, [".calendar-sub-region-name"]) || sourceButton.textContent.trim() });
      button.type = "button";
      button.dataset.region = region;
      button.setAttribute("aria-pressed", String(region === activeRegion));
      button.classList.toggle("is-active", region === activeRegion);
      button.addEventListener("click", () => {
        sourceButton.click();
        queueCalendarRefresh("region");
      });
      regionNav.append(button);
    });
    heading.append(regionNav);
  }
  const monthGrid = createElement("div", "md3cal-month-grid");
  const monthSources = Array.from(source.querySelectorAll(".calendar-month-wrapper"));
  monthSources.forEach((month, index) => {
    const card = buildCalendarMonth(month, index, activeRegion, { onExpand: queueCalendarRefresh });
    if (card) monthGrid.append(card);
  });
  if (!monthGrid.childElementCount) monthGrid.append(createStatus({tag:"p",className:"md3cal-empty",label:"No events match this region.",kind:"status"}));
  root.append(heading, monthGrid);
  const loadMoreSource = source.querySelector(".expand-grid-btn[data-expand-calendar]");
  if (loadMoreSource) {
    const more = createPillAction({ label: loadMoreSource.textContent.replace(/\s+/g, " ").trim() || "Load more events", className: "md3cal-more", primary: false, compact: false });
    more.type = "button";
    more.dataset.calendarMore = "";
    more.addEventListener("click", () => {
      loadMoreSource.click();
      queueCalendarRefresh("more");
    });
    root.append(more);
  }
  columns.classList.add("md3-calendar-mounted");
  columns.append(root);
}
export {
  queueCalendarRefresh,
  rebuildCalendarContent
};
