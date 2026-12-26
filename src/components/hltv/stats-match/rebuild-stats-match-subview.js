import { resultDataSource } from "./model.js";
import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
import { nodeText } from "../../foundation/text.js";
import { sourceText } from "../../../data/source.js";
import { buildResultViewLinks } from "./result-view-links.js";
import { buildResultMapLinks } from "./result-map-links.js";
import { renderResultDataView } from "./result-data-view.js";
import { buildResultStatsControls } from "./result-stats-controls.js";
import { decorateResultHeader } from "./decorate-result-header.js";
import { installResultViewTabs } from "./result-view-tabs.js";
function rebuildStatsMatchSubview(source, columns) {
  const data = resultDataSource(source), root = createElement("main");
  root.id = "hltv-md3-match-stats-root";
  const view = location.pathname.split("/")[3];
  root.dataset.view = view;
  const hero = createElement("header", "md3ms-card md3ms-hero");
  const names = Array.from(data.querySelectorAll(".round-swing-container .map-info h3")).slice(0, 2).map(nodeText);
  if (!names.length) data.querySelectorAll(".overview-table tr:first-child th img[alt]").forEach(image => names.push(image.alt));
  if (!names.length) data.querySelectorAll(".stats-rows .label-and-text").forEach((node) => names.push(nodeText(node)));
  if (!names.length) data.querySelectorAll(".playerSection table tr:first-child>td").forEach((node) => {
    const name = node.querySelector("img")?.alt;
    if (name) names.push(name);
  });
  const current = data.querySelector(".stats-match-map[href]:not(.inactive)");
  hero.append(createElement("p", "md3c-caption", sourceText(data, [".menu-header"])), createElement("h1", "", names.length === 2 ? names.join(" vs. ") : "Match statistics"), createElement("p", "md3c-caption", [sourceText(current, [".dynamic-map-name-full"]), sourceText(current, [".stats-match-map-result-score"])].filter(Boolean).join(" · ")));
  const maps = buildResultMapLinks(data);
  root.append(hero, buildResultViewLinks(data), maps);
  const content = createElement("div", "md3c-view");
  renderResultDataView(data, content, view, maps);
  root.append(content);
  const controls = buildResultStatsControls(columns);
  if (controls) root.append(controls);
  decorateResultHeader(root);
  installResultViewTabs(root, data);
  columns.classList.add("md3ms-mounted");
  columns.append(root);
}
export {
  rebuildStatsMatchSubview
};
