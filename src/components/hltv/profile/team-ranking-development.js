import {createTabPanel} from "../../navigation/tab-panel.js";
import { createStatus } from "../../communication/status.js";
import { createTabTrigger } from "../../navigation/tab-trigger.js";
import { createElement } from "../../foundation/element.js";

import { renderProfileChart } from "./chart.js";
function buildProfileTeamRankingDevelopment(source, budget) {
  const specs = [
    { key: "core", label: "For core", selector: ".core-chart-container" },
    { key: "team", label: "For team", selector: ".team-chart-container" }
  ];
  const views = specs.map((spec) => ({ ...spec, source: source.querySelector(spec.selector) })).filter((item) => item.source);
  if (!views.length) return null;
  if (budget?.remaining > 0) budget.remaining -= 1;
  const output = createElement("div", "md3p-data-node md3p-ranking-development");
  const controls = createElement("div", "md3p-ranking-controls");
  controls.setAttribute("role", "tablist");
  controls.setAttribute("aria-label", "Ranking history view");
  const panels = createElement("div", "md3p-ranking-panels");
  const buttons = [];
  const panelNodes = [];
  const sourceSelectedTeam = Boolean(source.querySelector(".chart-tabs .team-chart.selected,.chart-tabs-noabs .team-chart.selected"));
  const selectedIndex = Math.max(0, views.findIndex((item) => item.key === (sourceSelectedTeam ? "team" : "core")));
  views.forEach((item, index) => {
    const panelId = `hltv-md3-ranking-panel-${item.key}`;
    const button = createTabTrigger({ className: "md3p-ranking-tab", label: item.label });
    button.type = "button";
    button.id = `hltv-md3-ranking-tab-${item.key}`;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-controls", panelId);
    button.addEventListener("click", () => activate(index));
    button.addEventListener("keydown", (event) => {
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? views.length - 1 : (index + (event.key === "ArrowRight" ? 1 : views.length - 1)) % views.length;
      activate(next);
      buttons[next]?.focus();
    });
    buttons.push(button);
    controls.append(button);
    const panel = createElement("section", "md3p-ranking-view");
    panel.id = panelId;
    createTabPanel({element:panel});
    panel.setAttribute("aria-labelledby", button.id);
    const heading = item.source.querySelector("h2,h3,.standard-headline");
    panel.append(createElement("h4", "md3p-ranking-view-heading", heading?.textContent.replace(/\s+/g, " ").trim() || "Ranking development"));
    const statsSource = item.source.querySelector(".ranking-info");
    const stats = createElement("div", "md3p-ranking-stats");
    Array.from(statsSource?.querySelectorAll(":scope > .flex-col") || []).forEach((statSource) => {
      const label = statSource.querySelector(":scope > .sub-title")?.textContent.replace(/\s+/g, " ").trim();
      const values = Array.from(statSource.querySelectorAll(":scope > .flex > .value"));
      if (!label || !values.length) return;
      const card = createElement("div", "md3p-ranking-stat");
      card.append(createElement("span", "md3p-ranking-stat-label", label));
      const valueList = createElement("div", "md3p-ranking-stat-values");
      values.slice(0, 2).forEach((value, valueIndex) => {
        const className = valueIndex === 0 ? "md3p-ranking-stat-value is-hltv" : "md3p-ranking-stat-value is-valve";
        valueList.append(createElement("span", className, value.textContent.replace(/\s+/g, " ").trim()));
      });
      card.append(valueList);
      stats.append(card);
    });
    if (stats.childElementCount) panel.append(stats);
    const canvas = item.source.querySelector("[data-chartjs-config],canvas");
    const chart = canvas ? renderProfileChart(canvas) : null;
    if (chart) panel.append(chart);
    else panel.append(createStatus({tag:"p",className:"md3p-empty",label:"Ranking chart data is unavailable.",kind:"status"}));
    panelNodes.push(panel);
    panels.append(panel);
  });
  function activate(index) {
    buttons.forEach((button, buttonIndex) => {
      const selected = buttonIndex === index;
      button.classList.toggle("is-active", selected);
      button.setAttribute("aria-selected", selected ? "true" : "false");
      button.tabIndex = selected ? 0 : -1;
      panelNodes[buttonIndex].hidden = !selected;
    });
  }
  output.append(controls, panels);
  activate(selectedIndex);
  return output;
}
export {
  buildProfileTeamRankingDevelopment
};
