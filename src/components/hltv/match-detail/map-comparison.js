import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { createTabs } from "../../navigation/tabs.js";
import { nodeText } from "../../foundation/text.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";

function mapTeam(anchor) {
  const link = dataAnchor(anchor.getAttribute("href"), "md3md-map-team-link");
  const logo = appendDataImage(link, sourceImage(anchor, "img", 36), "md3md-map-crest", "");
  if (logo) logo.addEventListener("error", () => logo.remove(), { once: true });
  link.append(createElement("span", "md3md-map-team-name", nodeText(anchor) || anchor.querySelector("img")?.alt || ""));
  return link;
}

function mapLabel(map) {
  const name = nodeText(map.querySelector(".mapname")) || map.dataset.mapname;
  const label = createElement("strong", "md3md-map-label", name);
  label.setAttribute("translate", "no");
  label.dataset.map = name?.toLowerCase() || "";
  const art = appendDataImage(label, sourceImage(map, ".map-stats-infobox-mapname-holder img", 144), "md3md-map-art", "");
  if (art) art.addEventListener("error", () => art.remove(), { once: true });
  return label;
}

function mapValue(side) {
  const link = side.querySelector("a[href]");
  const stat = side.querySelector(".map-stats-infobox-winpercentage") || link;
  const count = nodeText(side.querySelector(".map-stats-infobox-maps-played"));
  const text = nodeText(stat) || nodeText(side).replace(count, "").trim();
  const match = text.match(/^(\d+(?:\.\d+)?)\s*%$/);
  const cell = link ? dataAnchor(link.getAttribute("href"), "md3md-map-value") : createElement("span", "md3md-map-value");
  const summary = createElement("span", "md3md-map-summary");
  summary.append(createElement("b", "", text && text !== "-" ? text : "—"));
  if (count) summary.append(createElement("small", "", count));
  const track = createElement("span", "md3md-map-track");
  track.setAttribute("aria-hidden", "true");
  if (match) track.style.setProperty("--rate", Math.min(100, Number(match[1])) + "%");
  else cell.classList.add("is-unrated");
  cell.append(summary, track);
  return cell;
}

export function buildMapComparison(source) {
  const native = source.querySelector(".map-stats-infobox");
  if (!native) return null;
  const anchors = native.querySelectorAll(".map-stats-infobox-header a[href]");
  if (anchors.length < 2) return null;
  const section = createCard({ tag: "section", className: "md3md-card" });
  section.id = "hltv-md3-match-map-comparison";
  const header = createElement("header", "md3md-map-header");
  const heading = createElement("h2", "md3md-card-title", "Map stats");
  const note = createElement("p", "md3md-map-note");
  const teams = createElement("div", "md3md-map-teams-heading");
  teams.append(mapTeam(anchors[0]), createElement("span", "", "Map"), mapTeam(anchors[1]));
  const panels = [];
  const items = [];
  for (const tab of native.querySelectorAll("[data-spider-tab-toggle-value]")) {
    const key = tab.dataset.spiderTabToggleValue;
    const data = native.querySelector('[map-stats-infobox="' + CSS.escape(key) + '"]');
    if (!data) continue;
    const panel = createElement("div", "md3md-map-panel");
    panel.id = "md3md-map-panel-" + key;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", "md3md-map-tab-" + key);
    panel.hidden = panels.length > 0;
    for (const map of data.querySelectorAll(".map-stats-infobox-maps")) {
      const sides = map.querySelectorAll(".map-stats-infobox-stats");
      if (sides.length < 2) continue;
      const row = createElement("div", "md3md-map-row");
      row.append(mapValue(sides[0]), mapLabel(map), mapValue(sides[1]));
      panel.append(row);
    }
    panels.push(panel);
    items.push({ id: "md3md-map-tab-" + key, label: nodeText(tab), value: key, panel: panel.id, note: tab.dataset.spiderDetailText || "" });
  }
  if (!items.length) return null;
  note.textContent = items[0].note;
  const tabs = createTabs({ label: "Map statistics", className: "md3md-map-tabs", items, onSelect: (_, index) => {
    panels.forEach((panel, i) => panel.hidden = i !== index);
    note.textContent = items[index].note;
  } });
  header.append(heading, note, tabs);
  section.append(header, teams, ...panels);
  return section;
}
