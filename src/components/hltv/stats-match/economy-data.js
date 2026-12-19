import { resultGraphRegistry, resultConfigModel } from "./model.js";
import { createMetricCard } from "../charts/metric-card.js";
import { resultPlot } from "../charts/plot.js";
import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { nodeText } from "../../foundation/text.js";
import { createTable, createTableCell } from "../../collections/table.js";
function renderEconomyData(source, container) {
  const registry = resultGraphRegistry(source), record = registry.read(source.querySelector("[data-chartjs-config]"));
  if (record) {
    const card = createMetricCard({ title: "Round start equipment value", description: "Equipment value at the start of every round. Hover or use arrow keys to inspect exact team values." });
    card.append(resultPlot(resultConfigModel(record, "Round start equipment value", "money")));
    container.append(card);
  }
  const breakdown = createMetricCard({ title: "Buy distribution", description: "Played rounds and wins by equipment category." });
  const teams = createElement("div", "md3c-economy-teams");
  source.querySelectorAll(".columns>.stats-rows").forEach((native) => {
    const team = createElement("article", "md3c-team-summary");
    const header = createElement("header", "md3c-player-heading");
    const logo = sourceImage(native, ".team-logo:not(.night-only)", 40);
    if (logo) appendDataImage(header, logo, "md3c-team-logo", "");
    header.append(createElement("h3", "", sourceText(native, [".label-and-text"])));
    team.append(header);
    native.querySelectorAll(".team-economy-stat").forEach((row) => {
      const entry = createElement("div", "md3c-buy-stat");
      entry.title = row.title;
      entry.append(createElement("span", "", nodeText(row.children[0])), createElement("strong", "", nodeText(row.children[1])));
      team.append(entry);
    });
    teams.append(team);
  });
  breakdown.append(teams);
  container.append(breakdown);
  let offset = 0;
  source.querySelectorAll(".equipment-categories").forEach((native, half) => {
    const card = createMetricCard({ title: half === 0 ? "First half economy" : "Second half economy", description: "P = pistol · E = eco · H = half buy · F = full buy. Filled cells won the round." });
    const scroll = createElement("div", "md3ms-table-scroll");
    const table = createTable({ className: "md3c-economy-rounds" });
    const head = createElement("thead"), hr = createElement("tr");
    hr.append(createTableCell({ tag: "th", className: "", label: "Team" }));
    const count = native.rows[0]?.cells.length - 1 || 0;
    for (let index = 0; index < count; index++) hr.append(createTableCell({ tag: "th", className: "", label: "R" + (offset + index + 1) }));
    head.append(hr);
    const body = createElement("tbody");
    Array.from(native.rows).forEach((row) => {
      const tr = createElement("tr");
      tr.append(createTableCell({ tag: "th", className: "", label: row.cells[0]?.querySelector("img")?.alt || "" }));
      Array.from(row.cells).slice(1).forEach((cell) => {
        const image = cell.querySelector("img"), src = image?.getAttribute("src") || "";
        const td = createTableCell({ tag: "td", className: "", label: void 0 });
        td.dataset.won = String(!image?.classList.contains("lost"));
        td.title = cell.title + " · " + (src.includes("/ct") ? "CT" : "T");
        td.append(createElement("strong", "", src.includes("Pistol") ? "P" : src.includes("Eco") ? "E" : src.includes("Force") ? "H" : "F"), createElement("small", "", Number(cell.title.match(/[\d.]+/)?.[0] || 0).toLocaleString("en-US")));
        tr.append(td);
      });
      body.append(tr);
    });
    table.append(head, body);
    scroll.append(table);
    card.append(scroll);
    container.append(card);
    offset += count;
  });
  container.dataset.sourceCharts = String(registry.records.length);
  container.dataset.mappedCharts = String(registry.used.size);
}
export {
  renderEconomyData
};
