import { createStatus } from "../../communication/status.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { fantasyMonthData } from "./model.js";
import { buildFantasyGameCard } from "./game-card.js";
import { createPillAction } from "../../actions/button.js";
import { pageTimeout } from "../../../core/resources.js";
export function buildFantasyTimeline(source, title, className, { onRefresh } = {}) {
  if (!source) return null;
  const section = createCard({ tag: "section", className: "md3fant-card md3fant-timeline " + (className || ""), label: void 0 });
  section.append(createElement("h2", "md3fant-section-title", title || sourceText(source, [".season-headline"]) || "Fantasy games"));
  const activeMonths = Array.from(source.querySelectorAll(".season-games-content-flex:not(.hidden-month)")).map((group) => ({ group, data: fantasyMonthData(group) })).filter((entry) => entry.data);
  const list = createElement("div", "md3fant-month-list");
  activeMonths.forEach(({ group, data }) => {
    const monthCard = createCard({ tag: "section", className: "md3fant-month-card", label: void 0 });
    const monthHeader = createElement("header", "md3fant-month-header");
    monthHeader.append(createElement("h3", "md3fant-month-title", data.title));
    if (data.summary) monthHeader.append(createElement("span", "md3fant-month-summary", data.summary));
    monthCard.append(monthHeader);
    const games = createElement("div", "md3fant-game-list");
    data.games.forEach((game) => {
      const card = buildFantasyGameCard(game);
      if (card) games.append(card);
    });
    if (games.childElementCount) monthCard.append(games);
    else monthCard.append(createStatus({tag:"p",className:"md3fant-empty",label:"No fantasy games scheduled for this month.",kind:"status"}));
    list.append(monthCard);
  });
  if (!list.childElementCount) list.append(createStatus({tag:"p",className:"md3fant-empty",label:"Fantasy games will appear here when the season schedule loads.",kind:"status"}));
  section.append(list);
  const controls = Array.from(source.querySelectorAll(".hidden-month-button"));
  if (controls.length) {
    const actions = createElement("div", "md3fant-timeline-actions");
    controls.slice(0, 2).forEach((control, index) => {
      const button = createPillAction({ label: control.textContent.replace(/\s+/g, " ").trim(), className: "md3fant-more-months", primary: false, compact: false });
      button.dataset.focusKey = className + "-" + index;
      button.type = "button";
      button.addEventListener("click", () => {
        control.click();
        pageTimeout(() => onRefresh?.(true), 320);
      });
      actions.append(button);
    });
    if (actions.childElementCount) section.append(actions);
  }
  return section;
}
