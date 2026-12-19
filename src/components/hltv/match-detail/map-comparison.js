import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { createTabs } from "../../navigation/tabs.js";
import { nodeText } from "../../foundation/text.js";

export function buildMapComparison(source) {
  const native = source.querySelector(".map-stats-infobox");
  if (!native) return null;
  const section = createCard({tag:"section",className:"md3md-card"});
  section.id = "hltv-md3-match-map-comparison";
  const teams = createElement("div","md3md-map-row");
  const anchors = native.querySelectorAll(".map-stats-infobox-header a[href]");
  if (anchors.length < 2) return null;
  const team = i => dataAnchor(anchors[i].getAttribute("href"), "md3md-text-link", nodeText(anchors[i]));
  teams.append(team(0),createElement("strong","","Map"),team(1));
  const panels = [];
  const items = [];
  for (const tab of native.querySelectorAll("[data-spider-tab-toggle-value]")) {
    const key = tab.dataset.spiderTabToggleValue;
    const data = native.querySelector('[map-stats-infobox="' + CSS.escape(key) + '"]');
    if (!data) continue;
    const panel = createElement("div","md3md-map-panel");
    panel.id = "md3md-map-panel-" + key;
    panel.setAttribute("role","tabpanel");
    panel.setAttribute("aria-labelledby","md3md-map-tab-" + key);
    panel.hidden = panels.length > 0;
    panel.append(createElement("p","md3md-muted",tab.dataset.spiderDetailText || ""));
    for (const map of data.querySelectorAll(".map-stats-infobox-maps")) {
      const row = createElement("div","md3md-map-row");
      const sides = map.querySelectorAll(".map-stats-infobox-stats");
      if (sides.length < 2) continue;
      const cell = i => {
        const link = sides[i].querySelector("a[href]");
        const el = link ? dataAnchor(link.getAttribute("href"),"md3md-text-link",nodeText(link)) : createElement("span","",nodeText(sides[i]));
        const count = nodeText(sides[i].querySelector(".map-stats-infobox-maps-played"));
        if (link && count) el.append(createElement("small","md3md-muted",count));
        return el;
      };
      row.append(cell(0),createElement("strong","",nodeText(map.querySelector(".mapname")) || map.dataset.mapname),cell(1));
      panel.append(row);
    }
    panels.push(panel);
    items.push({id:"md3md-map-tab-" + key, label:nodeText(tab),value:key,panel:panel.id});
  }
  if (!items.length) return null;
  section.append(createElement("h2","md3md-card-title","Map stats"),createTabs({label:"Map statistics",items,onSelect:(_,index) => {
    panels.forEach((panel,i) => panel.hidden = i !== index);
  }}),teams,...panels);
  return section;
}
