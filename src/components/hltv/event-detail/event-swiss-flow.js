import { createEventSection } from "./event-section.js";
import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { eventSourceJson } from "./event-source-json.js";
import { createMaterialList } from "../../collections/list.js";
import { createMaterialListItem } from "../../collections/list-item.js";
import { createEventSwissLegend, createEventSwissScrollControls } from "./event-swiss-scroll-controls.js";
import { installEventSwissArrows } from "./event-swiss-arrows.js";
import { installEventSwissSimulator } from "./event-swiss-simulator.js";
import { installEventSwissNativeControls } from "./event-swiss-native-controls.js";
import { createSwissOutcomeTeam } from "./event-swiss-team.js";

function readTeam(source) {
  const image = sourceImage(source, "img:not(.night-only)", 24) || sourceImage(source, "img", 24);
  const name = image?.alt || sourceText(source, [".team-name"]) || "TBD";
  return { image, name: name === "?" ? "TBD" : name };
}

function buildEventSwissFlow(source) {
  const chartSource = source?.querySelector(".swiss-visual-container");
  if (!chartSource) return null;
  const section = createEventSection("Swiss stage", "md3ed-swiss-card");
  const caption = createElement("p", "md3ed-chart-caption", "Three match wins to advance, three losses to be eliminated.");
  const scroll = createElement("div", "md3ed-chart-scroll");
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Swiss stage matchups by round");
  scroll.tabIndex = 0;
  const chart = createElement("div", "md3ed-swiss-flow");
  const sourceMatchLinks = /* @__PURE__ */ new Map();
  source.querySelectorAll('a.bottom-row[href*="/matches/"]').forEach((link) => {
    const id = link.getAttribute("href").match(/\/matches\/(\d+)/)?.[1];
    if (id) sourceMatchLinks.set(id, link.getAttribute("href"));
  });
  Array.from(chartSource.children).filter((node) => node.matches(".swiss-visual-column")).forEach((columnSource, columnIndex) => {
    const column = createElement("section", "md3ed-swiss-round");
    column.append(createElement("h3", "md3ed-swiss-round-title", `Round ${columnIndex + 1}`));
    columnSource.querySelectorAll(":scope > .swiss-visual-matchups-wrapper").forEach((groupSource) => {
      const group = createElement("section", "md3ed-swiss-group");
      const titles = Array.from(groupSource.querySelectorAll(":scope > .swiss-visual-matchups-title"), (node) => node.textContent.trim().replace(/\s*[-–:]\s*/, ":")).filter(Boolean);
      const uniqueTitles = [...new Set(titles)];
      if (uniqueTitles.length === 1) group.dataset.swissRecord = uniqueTitles[0];
      const advanced = groupSource.classList.contains("swiss-visual-matchups-advanced");
      const eliminated = groupSource.classList.contains("swiss-visual-matchups-eliminated");
      const outcomes = Array.from(groupSource.querySelectorAll(":scope > .swiss-matchups-team-wrapper"));
      if (outcomes.length || advanced || eliminated) {
        const isAdvance = !eliminated;
        group.classList.add(isAdvance ? "is-advanced" : "is-eliminated");
        group.append(createElement("h4", "md3ed-swiss-record", `${uniqueTitles.join(" / ")} · ${isAdvance ? "Advance" : "Eliminated"}`));
        outcomes.forEach((outcome, index) => {
          const bucket = createElement("div", "md3ed-swiss-outcome");
          const record = uniqueTitles[index];
          if (record) bucket.dataset.swissRecord = record;
          const list = createMaterialList({ className: "md3ed-swiss-list", label: record ? `Teams with a ${record} record` : "Teams" });
          outcome.querySelectorAll(":scope > .swiss-visual-team").forEach((team) => {
            const { name, image } = readTeam(team);
            list.append(createSwissOutcomeTeam(name, image));
          });
          bucket.append(list);
          group.append(bucket);
        });
      } else {
        group.append(createElement("h4", "md3ed-swiss-record", uniqueTitles.join(" / ")));
        const matches = createMaterialList({ className: "md3ed-swiss-list", label: uniqueTitles.length ? `${uniqueTitles.join(" / ")} matchups` : "Matchups" });
        groupSource.querySelectorAll(".swiss-visual-matchup").forEach((matchSource) => {
          const data = eventSourceJson(matchSource, "data-match-details-popup-json");
          const matchId = data?.ref?.matchId?.matchId;
          const href = matchId ? sourceMatchLinks.get(String(matchId)) : "";
          const matchup = createElement("span", "md3ed-swiss-matchup");
          matchSource.querySelectorAll(":scope > .swiss-visual-team").forEach((teamSource) => {
            const { name, image } = readTeam(teamSource);
            const team = createElement("span", "md3ed-swiss-match-team");
            if (name === "TBD") team.classList.add("is-pending");
            else appendDataImage(team, image, "md3ed-flow-logo", "");
            team.append(createElement("span", "md3ed-swiss-team-name", name));
            matchup.append(team);
          });
          matches.append(createMaterialListItem({ className: "md3ed-swiss-match", href, headline: matchup }));
        });
        group.append(matches);
      }
      column.append(group);
    });
    chart.append(column);
  });
  if (!chart.childElementCount) return null;
  scroll.append(chart);
  const overview = createElement("div", "md3ed-swiss-view-panel");
  overview.append(caption, createEventSwissLegend(), createEventSwissScrollControls(scroll), scroll);
  installEventSwissArrows(chart);
  installEventSwissNativeControls(overview, source);
  if (!installEventSwissSimulator(section, source, overview, scroll)) section.append(overview);
  return section;
}
export {
  buildEventSwissFlow
};
