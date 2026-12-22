import { createStatus } from "../../communication/status.js";
import { collectMatchData } from "./model.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { createIconButton } from "../../actions/icon-button.js";
import { matchScoreboardExpansion } from "../../../core/page-state.js";
function buildMatchCard(source) {
  const data = collectMatchData(source);
  if (!data?.href || (!data.placeholder && data.teams.length < 2)) return null;
  const card = createCard({ tag: "article", className: "md3m-match-card", label: void 0 });
  card.dataset.md3MatchId = data.id;
  const event = createElement("div", "md3m-event-line");
  if (data.eventLogo) appendDataImage(event, data.eventLogo, "md3m-event-logo", "");
  const eventId = source.dataset.eventId || source.querySelector(".match-event")?.dataset.eventId;
  const headline = eventId && source.closest(".contentCol")?.querySelector('.event-headline-wrapper[data-event-id="' + CSS.escape(eventId) + '"]');
  const eventHref = headline?.querySelector("a.event-headline[href]")?.getAttribute("href");
  const eventName = eventHref?.startsWith("/events/") ? dataAnchor(eventHref, "md3m-event-name", data.event) : createElement("span", "md3m-event-name", data.event);
  eventName.title = data.event;
  event.append(eventName);
  const fantasy = headline?.querySelector('a.matches-fantasy-cta[href^="/fantasy/"]');
  const prefix = data.event + " - ";
  const fixture = data.placeholder.startsWith(prefix) ? data.placeholder.slice(prefix.length).trim() || data.placeholder : data.placeholder;
  const showStage = data.stage && (data.teams.length === 2 || data.stage.toLowerCase() !== fixture.toLowerCase());
  if (showStage || data.stars || fantasy) {
    const meta = createElement("div", "md3m-event-meta");
    if (showStage) meta.append(createElement("span", "md3m-stage", data.stage));
    if (data.stars) meta.append(createElement("span", "md3m-rating", "★".repeat(Math.min(data.stars, 5))));
    if (fantasy) meta.append(dataAnchor(fantasy.getAttribute("href"), "md3m-fantasy", fantasy.textContent.trim() || "Fantasy"));
    event.append(meta);
  }
  const link = dataAnchor(data.href, "md3m-match-link");
  const status = createStatus({tag:"div",className:"md3m-status",label:undefined,kind:"status"});
  status.append(createElement("span", "md3m-status-primary" + (data.live ? " is-live" : ""), data.live ? "LIVE" : data.state || "TBD"));
  if (data.format) status.append(createElement("span", "md3m-status-secondary", data.format.toUpperCase()));
  const teams = createElement("div", "md3m-teams");
  teams.classList.toggle("is-pair", data.teams.length === 2);
  if (data.teams.length < 2) {
    const title = createElement("span", "md3m-fixture-title", fixture);
    title.title = data.placeholder;
    teams.append(title);
  }
  data.teams.forEach((team) => {
    const row = createElement("span", "md3m-team-row");
    if (team.image) appendDataImage(row, team.image, "md3m-team-logo", "");
    const name = createElement("span", "md3m-team-name", team.name || "TBD");
    name.title = name.textContent;
    row.append(name);
    if (team.score) row.append(createElement("span", "md3m-team-score", team.score));
    teams.append(row);
  });
  link.append(status, teams);
  const actions = createElement("div", "md3m-actions");
  const appendActionIcon = (element, path) => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", "20");
    icon.setAttribute("height", "20");
    icon.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shape.setAttribute("d", path);
    icon.append(shape);
    element.append(icon);
  };
  const proxyAction = (target, label, iconPath) => {
    if (!target) return;
    const button = createIconButton({ className: "md3m-action", label: void 0 });
    button.setAttribute("type", "button");
    button.title = label;
    button.setAttribute("aria-label", label);
    appendActionIcon(button, iconPath);
    button.addEventListener("click", (event2) => {
      event2.preventDefault();
      event2.stopPropagation();
      target.click();
    });
    actions.append(button);
  };
  if (data.analytics?.getAttribute("href")) {
    const analytics = dataAnchor(data.analytics.getAttribute("href"), "md3m-action md3m-analytics");
    analytics.title = "Odds and match statistics";
    analytics.setAttribute("aria-label", "Odds and match statistics");
    appendActionIcon(analytics, "M4 19h16v2H2V3h2v16Zm3-2H5v-5h2v5Zm5 0h-2V7h2v10Zm5 0h-2v-8h2v8Zm5 0h-2V5h2v12Z");
    actions.append(analytics);
  }
  if (data.scoreboard) {
    const scoreboard = createIconButton({ className: "md3m-action md3m-scoreboard", label: void 0 });
    scoreboard.setAttribute("type", "button");
    scoreboard.toggle = true;
    scoreboard.setAttribute("aria-label", "Show live scoreboard");
    scoreboard.setAttribute("aria-label-selected", "Hide live scoreboard");
    const setScoreboardExpanded = (expanded) => {
      scoreboard.selected = expanded;
      scoreboard.setAttribute("aria-expanded", String(expanded));
      scoreboard.title = expanded ? "Hide live scoreboard" : "Show live scoreboard";
    };
    setScoreboardExpanded(data.scoreboardExpanded);
    appendActionIcon(scoreboard, "M3 4h18v13H3V4Zm2 2v9h14V6H5Zm5 13h4v2h-4v-2Zm1-11h2v5h-2V8Zm-4 2h2v3H7v-3Zm8 1h2v2h-2v-2Z");
    scoreboard.addEventListener("click", (event2) => {
      event2.preventDefault();
      event2.stopPropagation();
      if (!data.scoreboard.isConnected) return;
      const expanded = scoreboard.getAttribute("aria-expanded") !== "true";
      matchScoreboardExpansion.set(source, expanded);
      data.scoreboard.click();
      setScoreboardExpanded(expanded);
    });
    actions.append(scoreboard);
  }
  proxyAction(data.pin, data.pinned ? "Unpin match" : "Pin match", "M16 9V4h1V2H7v2h1v5l-2 2v2h5v7l1 2 1-2v-7h5v-2l-2-2Z");
  card.append(event, link, actions);
  return card;
}
export {
  buildMatchCard
};
