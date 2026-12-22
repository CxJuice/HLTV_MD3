import { buildFantasyTimeline } from "../components/hltv/fantasy/timeline.js";

import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";




import { buildFantasyLeaderboard } from "../components/hltv/fantasy/leaderboard.js";
import { buildFantasyInformation } from "../components/hltv/fantasy/information.js";
import { installFantasyStyles } from "../components/hltv/fantasy/styles.js";

function rebuildFantasyPage(refresh = false) {
  const source = document.querySelector(".fantasy .fantasy-frontpage");
  const left = source?.querySelector(".frontpage-left");
  if (!source || !left) return;
  const columns = source.closest(".colCon");
  columns?.classList.add("md3fantasy-mounted");
  let root = source.querySelector("#hltv-md3-fantasy-root");
  if (root && !refresh) return;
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
  root.replaceChildren(title, dashboard);
  if (information.childElementCount) root.append(information);
  if (!root.isConnected) source.append(root);
  installFantasyStyles();
}
export {
  rebuildFantasyPage
};
