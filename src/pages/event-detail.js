import { createPageRoot } from "../layout/page-root.js";
import { isEventOverviewRoute } from "../core/routes.js";
import { location, navigationState, buildEventTabContext, buildEventOverviewSummary } from "../core/navigation.js";
import { installEventDetailStyles } from "../components/hltv/event-detail/styles.js";
import { installResultComponentStyles } from "../components/styles/result.js";
import { createElement } from "../components/foundation/element.js";
import { buildEventBracketSections } from "../components/hltv/event-detail/event-bracket-sections.js";
import { pageTimeout, PageIntersectionObserver } from "../core/resources.js";
import { appendEventInformation } from "../components/hltv/event-detail/event-information.js";
import { buildEventInviteStakes } from "../components/hltv/event-detail/event-invite-stakes.js";
import { buildEventSwissFlow } from "../components/hltv/event-detail/event-swiss-flow.js";
import { prepareEventCard } from "../components/hltv/event-detail/event-section.js";
import { appendEventLinks } from "../components/hltv/event-detail/event-links.js";
import { buildGroupStandings } from "../components/hltv/event-detail/event-standings.js";
import { buildAttendingTeams } from "../components/hltv/event-detail/event-teams.js";
import { buildPlacements } from "../components/hltv/event-detail/event-placements.js";
import { buildGalleries, buildEventNews } from "../components/hltv/event-detail/event-media.js";

export function rebuildEventDetail(source = document.querySelector(".contentCol .event-page"), columns = source?.closest(".colCon")) {
  if (!isEventOverviewRoute(location.pathname)) return;
  const hub = source?.querySelector(":scope > .event-hub");
  if (!source || !columns || !hub || columns.querySelector("#hltv-md3-event-detail-root")) return;
  installEventDetailStyles();
  installResultComponentStyles();
  const root = createPageRoot("event-detail", "md3ed-root", "Event overview");
  const eventHeader = columns.isConnected && buildEventTabContext(source);
  if (eventHeader) root.append(eventHeader);
  const eventSummary = buildEventOverviewSummary(source);
  if (eventSummary) root.append(eventSummary);
  appendEventLinks(root, source);
  const groupPlaySource = source.querySelector(".event-groups-container");
  const swiss = buildEventSwissFlow(groupPlaySource);
  if (swiss) root.append(prepareEventCard(swiss));
  const content = createElement("div", "md3ed-content");
  root.append(content);
  const sections = buildEventContent(source, groupPlaySource, content);
  if (swiss && PageIntersectionObserver && columns.isConnected && !navigationState.spaNavigation &&
      !location.hash && document.documentElement.classList.contains("hltv-md3-startup-pending")) {
    scheduleEventContent(content, sections);
  } else {
    // Tab swaps, anchors and short event pages need their final geometry now.
    while (!sections.next().done) { /* Finish all batches before mounting. */ }
  }
  columns.classList.add("md3ed-mounted");
  columns.append(root);
}

// Keep the placeholder with the event panel, even when a tab swap caches it.
// The page scope cancels pending work on navigation. A tall viewport or a
// restored collapsed Swiss stage brings the first batch forward.
function scheduleEventContent(content, sections) {
  content.setAttribute("aria-busy", "true");
  let started = false;
  const visible = new PageIntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) start();
  }, { rootMargin: "480px 0px" });
  function renderBatch() {
    let more = false;
    try {
      more = !sections.next().done;
    } finally {
      if (!more) content.removeAttribute("aria-busy");
    }
    if (more) pageTimeout(renderBatch, 0);
  }
  function start() {
    if (started) return;
    started = true;
    visible.disconnect();
    pageTimeout(renderBatch, 0);
  }
  visible.observe(content);
}

function* buildEventContent(source, groupPlaySource, content) {
  const main = createElement("div", "md3ed-main");
  const side = createElement("aside", "md3ed-side");
  const standings = buildGroupStandings(groupPlaySource);
  if (standings) main.append(prepareEventCard(standings));
  main.append(...buildEventBracketSections(source).map(prepareEventCard));
  appendEventInformation(source, side);
  for (const section of side.children) prepareEventCard(section);
  content.append(main);
  if (side.childElementCount) content.append(side);
  yield;

  for (const build of [buildPlacements, buildAttendingTeams, buildGalleries, buildEventNews]) {
    const section = build(source);
    if (section) main.append(prepareEventCard(section));
  }
  yield;
  const stakes = buildEventInviteStakes(source.querySelector(".event-two-col .vrs-event-stakes"));
  if (stakes) content.after(prepareEventCard(stakes));
}
