import {createTabPanel} from "../../navigation/tab-panel.js";
import { createElement } from "../../foundation/element.js";
import { createMetricCard } from "../charts/metric-card.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { nodeText } from "../../foundation/text.js";
import { buildResultRoundHistory } from "./result-round-history.js";
import { buildResultRatingChart } from "./result-rating-chart.js";
import { buildResultPlayerTable } from "./result-player-table.js";
import { createTabs } from "../../navigation/tabs.js";
import { createLabeledSwitch } from "../../selection/switch.js";
function buildResultOverviewContent(source) {
  const content = createElement("div", "md3ms-view-content");
  const overview = createMetricCard({ title: "Match overview", description: "Key results and standout players for the selected scope." });
  const metrics = createElement("dl", "md3c-stat-grid");
  source.querySelectorAll(".match-info-row").forEach((row) => {
    const label = sourceText(row, [".bold"]), value = sourceText(row, [".right"]);
    const entry = createElement("div", "md3c-stat-card");
    const dd = createElement("dd");
    if (/^Breakdown/i.test(label) && value.includes("(")) {
      const split = value.indexOf("(");
      dd.append(createElement("span", "", value.slice(0, split).trim()), createElement("small", "md3c-caption", value.slice(split)));
    } else dd.textContent = value;
    entry.append(createElement("dt", "", label), dd);
    metrics.append(entry);
  });
  overview.append(metrics);
  const leaders = createElement("div", "md3c-leader-grid");
  source.querySelectorAll(".most-x-box").forEach((native) => {
    const card = createElement("article", "md3ms-leader md3c-leader");
    const image = sourceImage(native, ":scope > img", 80);
    if (image) appendDataImage(card, image, "md3c-avatar", image.alt);
    const copy = createElement("div");
    const nativeLink = native.querySelector(".name>a");
    const player = dataAnchor(nativeLink?.getAttribute("href"), "md3c-player-name", nodeText(nativeLink));
    const flag = sourceImage(native, ".name .flag", 24);
    if (flag) {
      const holder = createElement("span");
      appendDataImage(holder, flag, "md3ms-flag", flag.alt);
      player.prepend(...holder.childNodes);
    }
    copy.append(createElement("p", "md3c-caption", sourceText(native, [".most-x-title"])), player, createElement("strong", "md3c-leader-value", sourceText(native, [".valueName"])));
    card.append(copy);
    leaders.append(card);
  });
  overview.append(leaders);
  content.append(overview);
  const rounds = buildResultRoundHistory(source);
  if (rounds) content.append(rounds);
  const rating = buildResultRatingChart(source);
  if (rating) content.append(rating);
  const players = createMetricCard({ title: "Players", description: "Team statistics · side and eco-adjusted filters." });
  players.id = "hltv-md3-stats-match-players";
  const tables = createElement("div", "md3ms-players");
  tables.id = "hltv-md3-stats-match-player-tables";
  createTabPanel({element:tables});
  let side = "totalstats", eco = false;
  const refresh = () => {
    tables.replaceChildren(...Array.from(source.querySelectorAll("table." + side)).map((native) => buildResultPlayerTable(native, eco)));
    tables.dataset.side = side;
    tables.dataset.eco = String(eco);
  };
  const sides = createTabs({ label: "Player statistics side", items: [["Both", "totalstats"], ["Terrorist", "tstats"], ["Counter-Terrorist", "ctstats"]].map(([label, value]) => ({ label, value, panel: tables.id })), onSelect: (value, index) => {
    side = value;
    tables.setAttribute("aria-labelledby", sides.children[index].id);
    refresh();
  } });
  tables.setAttribute("aria-labelledby", sides.children[0].id);
  players.append(sides, createLabeledSwitch({ label: "Eco-adjusted", ariaLabel: "Eco-adjusted statistics", className: "md3-result-switch", onChange: (value) => {
    eco = value;
    refresh();
  } }), tables);
  refresh();
  content.append(players);
  return content;
}
export {
  buildResultOverviewContent
};
