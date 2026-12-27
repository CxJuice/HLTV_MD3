import { pageTimeout } from "../core/resources.js";
import { commitStartupPageRender } from "../core/startup.js";
import { openOriginal } from "../core/original-view.js";
import { createPageRoot } from "../layout/page-root.js";
import { createPillAction } from "../components/actions/button.js";
import { rememberFocus } from "../components/state/refresh-focus.js";
import { buildFantasyTimeline } from "../components/hltv/fantasy/timeline.js";

import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { buildFantasyLeaderboard } from "../components/hltv/fantasy/leaderboard.js";
import { buildFantasyInformation } from "../components/hltv/fantasy/information.js";
import { installFantasyStyles } from "../components/hltv/fantasy/styles.js";

// Leave the native mount intact. Its child nodes may arrive several seconds
// after the document, or never arrive when the season request fails.
const pendingHosts = new WeakSet();
function awaitFantasyContent(host) {
  if (!host || pendingHosts.has(host)) return;
  pendingHosts.add(host);
  pageTimeout(() => {
    pendingHosts.delete(host);
    if (!host.isConnected || window.location.pathname.replace(/\/$/, "") !== "/fantasy" ||
        document.getElementById("hltv-md3-fantasy-root") || host.querySelector(".fantasy-frontpage .frontpage-left")) return;
    const root = createPageRoot("fantasy", "md3fant-root md3fant-wait", "HLTV Fantasy", "/fantasy");
    const status = createElement("p", "", "Fantasy data has not loaded yet.");
    status.setAttribute("role", "status");
    const actions = createElement("div", "md3fant-wait-actions");
    actions.append(
      createPillAction({ label: "Retry", primary: true, onClick: () => window.location.reload() }),
      createPillAction({ label: "Open source page", onClick: () => openOriginal(window.location.href) })
    );
    root.append(createElement("h1", "md3fant-page-title", "Fantasy"), status, actions);
    installFantasyStyles();
    host.closest(".colCon")?.classList.add("md3fantasy-mounted");
    host.before(root);
    commitStartupPageRender();
  }, 4500);
}

function rebuildFantasyPage(refresh = false) {
  const source = document.querySelector(".fantasy .fantasy-frontpage");
  const left = source?.querySelector(".frontpage-left");
  if (!source || !left) {
    awaitFantasyContent(document.querySelector(".colCon .contentCol > .fantasy"));
    return;
  }
  const columns = source.closest(".colCon");
  columns?.classList.add("md3fantasy-mounted");
  const waiting = columns?.querySelector("#hltv-md3-fantasy-root.md3fant-wait");
  let root = waiting || source.querySelector("#hltv-md3-fantasy-root");
  if (root && !waiting && !refresh) return;
  // Keep the route identity and visibility markers assigned by the router.
  root ??= createElement("main", "md3fant-root");
  root.id = "hltv-md3-fantasy-root";
  root.setAttribute("aria-label", "HLTV Fantasy");
  const seasonGames = left.querySelector(".season-games");
  const partnerGames = left.querySelector(".non-season-games .season-games");
  const standings = left.querySelector(".season-standing-container");
  const seasonTitle = sourceText(seasonGames, [".season-headline"]) || "Fantasy season";
  const dashboard = createElement("div", "md3fant-dashboard");
  const scheduleColumn = createElement("div", "md3fant-stack md3fant-schedule-column");
  const standingsColumn = createElement("div", "md3fant-stack md3fant-standings-column");
  const schedule = buildFantasyTimeline(seasonGames, seasonTitle, "md3fant-season-schedule", { onRefresh: rebuildFantasyPage });
  const leaderboard = buildFantasyLeaderboard(standings);
  if (schedule) scheduleColumn.append(schedule);
  if (leaderboard) standingsColumn.append(leaderboard);
  if (partnerGames) {
    const partnerTitle = sourceText(partnerGames, [".season-headline"]) || "Partner Games";
    const partners = buildFantasyTimeline(partnerGames, partnerTitle, "md3fant-partner-schedule", { onRefresh: rebuildFantasyPage });
    if (partners) scheduleColumn.append(partners);
  }
  if (scheduleColumn.childElementCount) dashboard.append(scheduleColumn);
  if (standingsColumn.childElementCount) dashboard.append(standingsColumn);
  const information = createElement("div", "md3fant-information-grid");
  const standing = standings?.querySelector(".tabs-content") || standings?.querySelector(".season-tab-content");
  const prizes = standing?.querySelector(".season-prizes");
  const about = standing?.querySelector(".about-season");
  const points = standing?.querySelector(".points-system");
  [prizes, about, points].forEach((item) => {
    const card = buildFantasyInformation(item);
    if (card && card.childElementCount > 1) information.append(card);
  });
  const title = createElement("h1", "md3fant-page-title", "Fantasy");
  title.tabIndex = -1;
  const restoreFocus = rememberFocus(root);
  const origin = root.contains(document.activeElement) ? document.activeElement.closest(".md3fant-timeline") : null;
  const existing = new Set(Array.from(origin?.querySelectorAll(".md3fant-month-title") || [], node => node.textContent));
  root.replaceChildren(title, dashboard);
  if (information.childElementCount) root.append(information);
  if (waiting) root.classList.remove("md3fant-wait");
  if (!root.isConnected || waiting) source.append(root);
  installFantasyStyles();
  const timeline = origin && root.querySelector(origin.classList.contains("md3fant-season-schedule") ?
    ".md3fant-season-schedule" : ".md3fant-partner-schedule");
  const month = Array.from(timeline?.querySelectorAll(".md3fant-month-card") || [])
    .find(node => !existing.has(node.querySelector(".md3fant-month-title")?.textContent));
  if (month) {
    month.tabIndex = -1;
    month.focus({ preventScroll: true });
    month.scrollIntoView({ block: "nearest" });
  } else {
    restoreFocus(root, waiting ? title : timeline?.querySelector(".md3fant-game-card"));
  }
}
export {
  rebuildFantasyPage
};
