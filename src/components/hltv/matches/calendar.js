import { pageState } from "../../../core/page-state.js";
import { createElement } from "../../foundation/element.js";
import { createIconButton } from "../../actions/icon-button.js";
import { shiftMatchCalendarMonth, formatMatchCalendarDate } from "./model.js";
import { refreshMatchesCalendar } from "./refresh-matches-calendar.js";
import { selectMatchesCalendarDate } from "./select-matches-calendar-date.js";
import { moveMatchesCalendarFocus } from "./move-matches-calendar-focus.js";
import { matchesCalendarDateKey } from "./calendar-date-key.js";
function buildMatchesCalendar(source) {
  const original = source?.querySelector(".calendar-wrapper");
  if (!original) return null;
  const originalDates = Array.from(original.querySelectorAll(".calendar-dates .calendar-day[data-calendar-day]"));
  const firstOriginalDate = originalDates[0]?.dataset.calendarDay || "";
  const today = original.querySelector(".calendar-dates .calendar-day.today[data-calendar-day]")?.dataset.calendarDay || firstOriginalDate;
  const firstAvailableMonth = firstOriginalDate.slice(0, 7);
  if (!pageState.selectedMatchCalendarMonth) pageState.selectedMatchCalendarMonth = firstAvailableMonth || today.slice(0, 7);
  const [calendarYear, calendarMonthNumber] = pageState.selectedMatchCalendarMonth.split("-").map(Number);
  const monthDate = new Date(calendarYear, calendarMonthNumber - 1, 1, 12);
  const daysInMonth = new Date(calendarYear, calendarMonthNumber, 0, 12).getDate();
  const mondayOffset = (monthDate.getDay() + 6) % 7;
  const monthTitle = monthDate.toLocaleDateString(void 0, { month: "long", year: "numeric" });
  const calendar = createElement("div", "md3m-calendar");
  const month = createElement("div", "md3m-calendar-month");
  const makeNav = (label, amount) => {
    const button = createIconButton({ className: "md3m-calendar-nav", label: void 0 });
    button.type = "button";
    button.setAttribute("aria-label", label);
    button.setAttribute("touch-target", "wrapper");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", "24");
    icon.setAttribute("height", "24");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
    path.setAttribute("d", amount < 0 ? "M15 18l-6-6 6-6" : "M9 18l6-6-6-6");
    path.setAttribute("fill", "none");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    icon.append(path);
    button.append(icon);
    if (amount < 0 && pageState.selectedMatchCalendarMonth <= firstAvailableMonth) button.disabled = true;
    button.addEventListener("click", () => {
      pageState.selectedMatchCalendarMonth = shiftMatchCalendarMonth(pageState.selectedMatchCalendarMonth, amount);
      refreshMatchesCalendar(calendar, source);
    });
    return button;
  };
  month.append(makeNav("Previous month", -1), createElement("span", "md3m-calendar-month-label", monthTitle), makeNav("Next month", 1));
  calendar.append(month);
  const weekdays = createElement("div", "md3m-calendar-weekdays");
  Array.from(original.querySelectorAll(".calendar-days .calendar-day")).forEach((day) => {
    const weekday = createElement("span", "", day.textContent.trim());
    weekday.setAttribute("aria-hidden", "true");
    weekdays.append(weekday);
  });
  calendar.append(weekdays);
  const dates = createElement("div", "md3m-calendar-dates");
  dates.setAttribute("role", "group");
  dates.setAttribute("aria-label", monthTitle);
  const activeDate = pageState.draftMatchDateRange.end || pageState.draftMatchDateRange.start || today;
  const visibleCellCount = Math.ceil((mondayOffset + daysInMonth) / 7) * 7;
  for (let index = 0; index < visibleCellCount; index += 1) {
    const dayNumber = index - mondayOffset + 1;
    if (dayNumber < 1 || dayNumber > daysInMonth) {
      dates.append(createElement("span", "md3m-calendar-blank"));
      continue;
    }
    const value = pageState.selectedMatchCalendarMonth + "-" + String(dayNumber).padStart(2, "0");
    const sourceDay = originalDates.find((day) => day.dataset.calendarDay === value);
    const cell = createElement("span", "md3m-calendar-cell");
    const { start, end } = pageState.draftMatchDateRange;
    const isEndpoint = Boolean(start && (value === start || value === end));
    const inRange = Boolean(start && end && value >= start && value <= end);
    const tag = isEndpoint ? "md-filled-button" : inRange ? "md-filled-tonal-button" : "md-text-button";
    const button = createElement(tag, "md3m-calendar-day", String(dayNumber));
    button.type = "button";
    button.setAttribute("touch-target", "none");
    button.dataset.md3CalendarDay = value;
    button.setAttribute("aria-label", formatMatchCalendarDate(value));
    button.setAttribute("aria-pressed", String(inRange || isEndpoint));
    button.tabIndex = value === activeDate ? 0 : -1;
    if (inRange) {
      cell.classList.add("is-in-range");
      button.classList.add("is-in-range");
    }
    if (isEndpoint) {
      button.classList.add("is-active");
      if (value === start) cell.classList.add("is-range-start");
      if (value === end) cell.classList.add("is-range-end");
    }
    if (sourceDay?.classList.contains("today") || value === today) {
      button.classList.add("is-today");
      button.setAttribute("aria-current", "date");
    }
    if ((sourceDay?.classList.contains("in-active") || today && value < today) && !button.classList.contains("is-today")) button.classList.add("is-past");
    button.addEventListener("click", () => selectMatchesCalendarDate(value, calendar, source));
    cell.append(button);
    dates.append(cell);
  }
  dates.addEventListener("keydown", (event) => {
    const focusedDay = event.target.closest("[data-md3-calendar-day]");
    if (!focusedDay) return;
    const current = /* @__PURE__ */ new Date(focusedDay.dataset.md3CalendarDay + "T12:00:00");
    const moveByDays = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (event.key in moveByDays) {
      event.preventDefault();
      current.setDate(current.getDate() + moveByDays[event.key]);
      moveMatchesCalendarFocus(matchesCalendarDateKey(current), calendar, source);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      const offset = (current.getDay() + 6) % 7;
      current.setDate(current.getDate() + (event.key === "Home" ? -offset : 6 - offset));
      moveMatchesCalendarFocus(matchesCalendarDateKey(current), calendar, source);
    } else if (event.key === "PageUp" || event.key === "PageDown") {
      event.preventDefault();
      const amount = (event.key === "PageUp" ? -1 : 1) * (event.altKey ? 12 : 1);
      const nextMonth = shiftMatchCalendarMonth(focusedDay.dataset.md3CalendarDay.slice(0, 7), amount);
      const [year, monthNumber] = nextMonth.split("-").map(Number);
      current.setFullYear(year, monthNumber - 1, Math.min(current.getDate(), new Date(year, monthNumber, 0, 12).getDate()));
      moveMatchesCalendarFocus(matchesCalendarDateKey(current), calendar, source);
    }
  });
  calendar.append(dates);
  return calendar;
}
export {
  buildMatchesCalendar
};
