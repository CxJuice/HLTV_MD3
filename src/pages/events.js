import { mountMobileFilters } from '../components/selection/filters.js';
import { buildOngoingEventsSection } from '../components/hltv/events/ongoing-section.js';
import { createElement } from "../components/foundation/element.js";
import { buildEventsArchivePagination } from "../components/hltv/events/archive-pagination.js";
import { buildEventsArchiveCard } from "../components/hltv/events/archive-card.js";
import { createCard } from "../components/containment/card.js";
import { sourceText } from "../data/source.js";
import { buildEventsFilters } from "../components/hltv/events/filters.js";
import { installEventsArchiveStyles, installEventsStyles } from "../components/hltv/events/styles.js";

import { buildUpcomingEventCard } from "../components/hltv/events/upcoming-event-card.js";
function rebuildEventsArchivePage() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol > .events-page");
  const sidebar = document.querySelector(".leftCol .events-page");
  if (!columns || !source || document.getElementById("hltv-md3-events-archive-root")) return;
  const root = createElement("main", "md3ea-root");
  root.id = "hltv-md3-events-archive-root";
  root.setAttribute("aria-label", "Events archive");
  const layout = createElement("div", "md3ea-layout");
  const main = createElement("div", "md3ea-main");
  const heading = createElement("header", "md3ea-heading");
  const headingCopy = createElement("div", "md3ea-heading-copy");
  headingCopy.append(createElement("p", "md3ea-eyebrow", "HLTV · EVENTS"));
  headingCopy.append(createElement("h1", "md3ea-title", "Event archive"));
  heading.append(headingCopy);
  const topPagination = buildEventsArchivePagination(source, "pagination-top");
  if (topPagination) heading.append(topPagination);
  main.append(heading);
  const months = Array.from(source.querySelectorAll(":scope > .events-month"));
  months.forEach((monthSource) => {
    const events = Array.from(monthSource.querySelectorAll(":scope > a.small-event, :scope > a.big-event, :scope > .big-events > a, :scope > .big-events > .big-event"));
    const cards = events.map(buildEventsArchiveCard).filter(Boolean);
    if (!cards.length) return;
    const section = createCard({ tag: "section", className: "md3ea-month-card", label: void 0 });
    // Pagination can immediately follow the year without a separating space.
    const headline = monthSource.querySelector(":scope > .standard-headline")?.cloneNode(true);
    headline?.querySelector(".pagination-component")?.remove();
    const title = headline?.textContent.trim() || "Archived events";
    section.append(createElement("h2", "md3ea-month-title", title));
    const grid = createElement("div", "md3ea-event-grid");
    grid.append(...cards);
    section.append(grid);
    main.append(section);
  });
  if (main.querySelectorAll(".md3ea-event-card").length === 0) {
    main.append(createCard({ tag: "section", className: "md3ea-empty-card", label: "No archived events are available on this page." }));
  }
  const bottomPagination = buildEventsArchivePagination(source.querySelector(".pagination-component.pagination-bottom") ? source : null, "pagination-bottom");
  if (bottomPagination) main.append(bottomPagination);
  const aside = createElement("aside", "md3ea-aside");
  const filters = buildEventsFilters(sidebar);
  if (filters) aside.append(filters);
  layout.append(main);
  if (aside.childElementCount) layout.insertBefore(aside, filters ? main : null);
  root.append(layout);
  mountMobileFilters(layout, filters, 'events');
  columns.classList.add("md3-events-archive-mounted");
  columns.append(root);
  installEventsArchiveStyles();
}
function rebuildEventsPage() {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .events-page");
  const sidebar = document.querySelector(".leftCol .events-page");
  if (!grid || !source || document.getElementById("hltv-md3-events-root")) return;
  const root = createElement("main", "md3-events-root");
  root.id = "hltv-md3-events-root";
  root.setAttribute("aria-label", "Counter-Strike events");
  const layout = createElement("div", "md3e-layout");
  const main = createElement("div", "md3e-main");
  const ongoing = buildOngoingEventsSection(source);
  if (ongoing) main.append(ongoing);
  const months = Array.from(source.querySelectorAll('.events-holder > .events-month'));
  if (months.length) main.append(createElement('h2', 'md3e-upcoming-title', 'Upcoming events'));
  months.forEach((monthSource, index) => {
    const section = createElement('section', 'md3e-section md3e-month-section');
    const heading = createElement('h3', 'md3e-section-title', sourceText(monthSource, [':scope > .standard-headline']) || 'Upcoming events');
    heading.id = 'hltv-md3-events-month-' + index; section.setAttribute('aria-labelledby', heading.id);
    section.append(heading);
    for (const [selector, className] of [
      [':scope > .big-events > .big-event', 'md3e-featured-grid'],
      [':scope > a.small-event', 'md3e-upcoming-grid']
    ]) {
      const cards = createElement('div', className);
      Array.from(monthSource.querySelectorAll(selector)).map(buildUpcomingEventCard).filter(Boolean).forEach(card => cards.append(card));
      if (cards.childElementCount) section.append(cards);
    }
    if (section.children.length > 1) main.append(section);
  });
  const aside = createElement("aside", "md3e-aside");
  const filters = buildEventsFilters(sidebar);
  if (filters) aside.append(filters);
  layout.append(main);
  if (aside.childElementCount) layout.insertBefore(aside, filters ? main : null);
  root.append(layout);
  mountMobileFilters(layout, filters, 'events');
  grid.classList.add("md3-events-mounted");
  grid.append(root);
  installEventsStyles();
}
export {
  rebuildEventsArchivePage,
  rebuildEventsPage
};
