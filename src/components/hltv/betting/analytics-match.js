import {createListItem} from "../../collections/list-item.js";
import { sourceText } from "../../../data/source.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { appendBettingImage } from "./image.js";
import { createList } from "../../collections/list.js";
import { bettingPredictionPercent } from "./prediction-percent.js";
import { safeProfileHref } from "../profile/model.js";
import { createActionLink } from "../../actions/button.js";
import { dataAnchor } from "../../navigation/link.js";
function buildBettingAnalyticsMatch(matchSource, teamSources) {
  if (!(matchSource instanceof Element)) return null;
  const top = matchSource.querySelector(".bc-analytics-insights-top");
  const eventCell = top?.querySelector(".bc-analytics-eventname");
  const eventLogo = eventCell?.querySelector("img");
  const eventName = sourceText(eventCell, [".text-ellipsis"]) || eventCell?.textContent.replace(/\s+/g, " ").trim() || "Upcoming match";
  const format = sourceText(matchSource, [".bc-analytics-insights-map-type"]);
  const timeSource = matchSource.querySelector(".bc-analytics-insights-cell0 [data-unix]");
  const timeLabel = timeSource?.textContent.replace(/\s+/g, " ").trim() || "";
  const unix = Number(timeSource?.getAttribute("data-unix"));
  const teamRows = Array.from(matchSource.querySelectorAll(".bc-analytics-insights-team-row"));
  const rankRows = Array.from(matchSource.querySelectorAll(".bc-analytics-rank-form"));
  const oddsRows = Array.from(matchSource.querySelectorAll(".bc-analytics-best-o-container"));
  const teamData = teamRows.slice(0, 2).map((row, index) => {
    const name = sourceText(row, [".bc-analytics-insights-team-name"]) || "Team " + (index + 1);
    const image = row.querySelector("img");
    return {
      name,
      logo: image,
      rank: rankRows[index]?.textContent.replace(/\s+/g, " ").trim() || "",
      odds: oddsRows[index]?.textContent.replace(/\s+/g, " ").trim() || "—",
      insights: Array.from(teamSources[index]?.querySelectorAll(".bc-analytics-insight") || []).map((item) => item.textContent.replace(/\s+/g, " ").trim()).filter(Boolean)
    };
  });
  if (!teamData.length) return null;
  const card = createCard({ tag: "article", className: "md3b-match-card", label: void 0 });
  const header = createElement("header", "md3b-match-header");
  const event = createElement("div", "md3b-event");
  if (!appendBettingImage(event, eventLogo, "md3b-event-logo", eventName)) event.append(createElement("span", "md3b-event-mark", "CS2"));
  event.append(createElement("span", "md3b-event-name", eventName));
  const meta = createElement("div", "md3b-match-meta");
  if (format) meta.append(createElement("span", "md3b-meta-chip", format));
  if (timeLabel) {
    const time = createElement("time", "md3b-meta-time", timeLabel);
    if (Number.isFinite(unix) && unix > 0) time.dateTime = new Date(unix).toISOString();
    meta.append(time);
  }
  header.append(event, meta);
  const teamGrid = createElement("div", "md3b-teams");
  teamData.forEach((team, index) => {
    const identity = createElement("div", "md3b-team");
    const logo = createElement("span", "md3b-team-logo");
    if (!appendBettingImage(logo, team.logo, "md3b-team-image", team.name)) logo.append(createElement("span", "md3b-team-initial", team.name.slice(0, 1)));
    const name = createElement("span", "md3b-team-name", team.name);
    const rank = createElement("span", "md3b-team-rank", team.rank || "Unranked");
    identity.append(logo, name, rank);
    const market = createElement("div", "md3b-market");
    market.append(createElement("span", "md3b-market-label", "Best odds"), createElement("span", "md3b-market-value", team.odds || "—"));
    const teamCard = createCard({ tag: "section", className: "md3b-team-card", label: void 0 });
    teamCard.setAttribute("aria-label", team.name + " match information");
    teamCard.append(identity, market);
    const recent = createElement("div", "md3b-recent");
    for (const match of rankRows[index]?.querySelectorAll('a.bc-analytics-form-link[href^="/matches/"]') || []) {
      const result = match.querySelector(".form-win") ? "Win" : match.querySelector(".form-lost") ? "Loss" : "Match";
      const link = dataAnchor(match.getAttribute("href"), "md3b-form-link", result === "Match" ? "–" : result[0]);
      link.dataset.result = result;
      link.title = match.title || team.name + " · " + result + " · " + (recent.childElementCount + 1);
      link.setAttribute("aria-label", link.title);
      recent.append(link);
    }
    if (recent.childElementCount) teamCard.append(recent);
    const teamInsight = teamSources[index];
    const insightItems = team.insights;
    if (insightItems.length) {
      const details = document.createElement("details");
      details.className = "md3b-insights";
      const summary = document.createElement("summary");
      summary.textContent = team.name + " insights (" + insightItems.length + ")";
      const list = createList({ tag: "ul", className: "md3b-insight-list" });
      insightItems.forEach((text) => list.append(createListItem({className:"md3b-insight",label:text})));
      details.append(summary, list);
      teamCard.append(details);
    }
    teamGrid.append(teamCard);
  });
  const percentages = Array.from(matchSource.querySelectorAll(".bc-analytics-insights-match-prediction-value"));
  const probabilityValues = percentages.slice(0, 2).map(bettingPredictionPercent);
  if (probabilityValues.some((value) => value !== null)) {
    const prediction = createElement("div", "md3b-prediction");
    prediction.append(createElement("span", "md3b-prediction-title", "User prediction"));
    const bar = createElement("div", "md3b-prediction-bar");
    bar.setAttribute("role", "img");
    bar.setAttribute("aria-label", teamData.map((team, index) => team.name + " " + (probabilityValues[index] === null ? "—" : Math.round(probabilityValues[index]) + "%")).join(", "));
    probabilityValues.forEach((value, index) => {
      const segment = createElement("span", "md3b-prediction-segment team-" + (index + 1));
      segment.style.width = (value === null ? 50 : value) + "%";
      bar.append(segment);
    });
    const labels = createElement("div", "md3b-prediction-labels");
    probabilityValues.forEach((value, index) => labels.append(createElement("span", "", teamData[index]?.name + " · " + (value === null ? "—" : Math.round(value) + "%"))));
    prediction.append(bar, labels);
    card.append(header, teamGrid, prediction);
  } else card.append(header, teamGrid);
  const analysisLink = matchSource.querySelector(".bc-analytics-insights-bottom-link[href]");
  const href = analysisLink && safeProfileHref(analysisLink.getAttribute("href"));
  if (href) card.append(createActionLink(href, "md3b-analysis-link", "Full match analysis", { primary: false, compact: false }));
  return card;
}
export {
  buildBettingAnalyticsMatch
};
