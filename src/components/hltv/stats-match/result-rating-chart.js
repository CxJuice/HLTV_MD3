import { resultConfigModel } from "./model.js";
import { sourceText } from "../../../data/source.js";
import { nodeText } from "../../foundation/text.js";
import { createMetricCard } from "../charts/metric-card.js";
import { resultPlot } from "../charts/plot.js";
function buildResultRatingChart(source) {
  const node = source.querySelector("[data-chartjs-config]");
  if (!node) return null;
  const record = { id: "rating", config: JSON.parse(node.getAttribute("data-chartjs-config")) };
  const model = resultConfigModel(record, "Player rating 3.0");
  model.kind = "hbar";
  model.min = 0;
  model.references = [{ value: 1, label: "1.00" }];
  const teams = [], colors = /* @__PURE__ */ new Map();
  source.querySelectorAll("table.totalstats").forEach((table, index) => {
    const name = sourceText(table, [".st-teamname"]);
    if (name) teams.push({ name, color: index ? "var(--md-sys-color-tertiary)" : "var(--md-sys-color-primary)" });
    table.querySelectorAll("tbody tr").forEach((row) => {
      const player = row.querySelector('a[href*="/player"]');
      if (player) colors.set(nodeText(player), index ? "var(--md-sys-color-tertiary)" : "var(--md-sys-color-primary)");
    });
  });
  model.series[0].name = "Rating 3.0";
  model.series[0].points.forEach((point, index) => point.color = colors.get(model.labels[index]) || "var(--md-sys-color-primary)");
  if (teams.length) model.legend = teams;
  const card = createMetricCard({ title: "Player rating 3.0", description: "Rating 3.0 · 1.00 reference." });
  card.classList.add("md3c-rating-card");
  card.append(resultPlot(model));
  return card;
}
export {
  buildResultRatingChart
};
