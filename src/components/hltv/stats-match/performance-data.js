import { resultGraphRegistry, resultTooltipText, resultConfigModel } from "./model.js";
import { createMetricCard } from "../charts/metric-card.js";
import { nodeText } from "../../foundation/text.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createSelect } from "../../inputs/select.js";
import { resultReplaceCharts } from "./result-replace-charts.js";
import { resultPlot } from "../charts/plot.js";
import { appendDataImage } from "../../media/image.js";
import { createTable } from "../../collections/table.js";
import { dataAnchor } from "../../navigation/link.js";
import { createFilterSet } from "../../selection/chips.js";
function renderPerformanceData(source, container) {
  const registry = resultGraphRegistry(source);
  const comparison = createMetricCard({ title: "Performance overview", description: "Team totals for the selected map." });
  const teamNames = Array.from(source.querySelectorAll(".overview-table tr:first-child th")).slice(1).map((cell) => cell.querySelector("img")?.alt).filter(Boolean);
  const totals = Array.from(source.querySelectorAll(".overview-table tr")).slice(1).map((row) => ({ label: nodeText(row.children[0]), a: Number(nodeText(row.children[1])), b: Number(nodeText(row.children[3])) }));
  const compareGrid = createElement("div", "md3c-comparison-grid");
  totals.forEach((row) => {
    const item = createElement("article", "md3c-comparison");
    item.append(createElement("h3", "", row.label));
    const values = createElement("div", "md3c-comparison-values");
    values.append(createElement("strong", "", String(row.a)), createElement("strong", "", String(row.b)));
    const track = createElement("div", "md3c-comparison-track");
    const first = createElement("span");
    first.style.width = row.a / (row.a + row.b || 1) * 100 + "%";
    track.append(first);
    item.append(values, track, createElement("p", "md3c-caption", teamNames.join(" / ")));
    compareGrid.append(item);
  });
  comparison.append(compareGrid);
  container.append(comparison);
  const players = Array.from(source.querySelectorAll(".round-swing-container")).map((native, index) => {
    const selector = source.querySelectorAll(".round-swing-player")[index];
    const tips = new Map(Array.from(native.querySelectorAll("[id]")).map((node) => [node.id, resultTooltipText(node)]));
    const match = registry.read(native.querySelector(".match-round-swing [data-chartjs-config]"));
    const rounds = Array.from(native.querySelectorAll(".round-swing-events")).map((round, i) => ({ record: registry.read(round.querySelector("[data-chartjs-config]")), side: round.classList.contains("ct-side") ? "CT" : "T", outcome: (native.querySelector('.round-history [data-toggle-value="round' + (i + 1) + '"] img')?.getAttribute("src") || "").split("/").pop().replace(/\.[^.]+$/, "").replace(/_/g, " ") }));
    return { name: sourceText(selector, [".player-nick"]), total: sourceText(selector, [".player-round-swing-total"]), photo: sourceImage(selector, ".bodyShot-player", 80), team: sourceImage(selector, ".bodyShot-team", 24)?.alt || "", match, rounds, tips };
  });
  if (players.length) {
    const extent = Math.ceil(Math.max(0.1, ...players.flatMap((player) => player.match.config.data.datasets[0].data.map((point) => Math.abs(Number(point.y))))) * 10) / 10;
    const swing = createMetricCard({ title: "Round swing", description: "Select a player and a round. Click a bar or press Enter to inspect the round.", className: "md3c-swing" });
    const tools = createElement("div", "md3c-toolbar");
    const plots = createElement("div", "md3c-swing-plots");
    const matchPlot = createElement("div");
    const eventPlot = createElement("div");
    plots.append(matchPlot, eventPlot);
    let selectedPlayer = 0, selectedRound = 0;
    const roundSelect = createSelect({ className: "md3c-select", label: "Round", items: players[0].rounds.map((_, i) => ({ value: i, label: "Round " + (i + 1) })), value: 0, onChange: (value) => {
      selectedRound = Number(value);
      refreshEvents();
    } });
    roundSelect.classList.add("md3c-round-select");
    const refreshEvents = () => {
      const player = players[selectedPlayer], round = player.rounds[selectedRound];
      if (!round?.record) {
        resultReplaceCharts(eventPlot, createElement("p", "", "No event data for this round."));
        return;
      }
      const model = resultConfigModel(round.record, "Round " + (selectedRound + 1) + " · " + player.team + " win probability", "percent");
      model.min = 0;
      model.max = 1;
      model.labels = model.series[0].points.map((_, i) => "Event " + (i + 1));
      model.series[0].name = player.team + " win probability";
      model.series[0].points.forEach((point, i) => {
        point.detail = player.tips.get(round.record.config.data.datasets[0].data[i].tooltipId) || "";
      });
      const title = createElement("h3", "md3c-plot-title", "Round " + (selectedRound + 1) + " · " + round.side + " side · " + round.outcome);
      resultReplaceCharts(eventPlot, title, resultPlot(model));
      eventPlot.dataset.round = String(selectedRound + 1);
    };
    const refreshPlayer = () => {
      const player = players[selectedPlayer];
      const model = resultConfigModel(player.match, player.name + " round swing", "swing");
      model.labels = model.labels.map((value) => "Round " + value);
      model.series[0].name = player.name;
      model.min = -extent;
      model.max = extent;
      model.legend = [{ name: "Positive swing", color: "var(--md-sys-color-primary)" }, { name: "Negative swing", color: "var(--md-sys-color-error)" }];
      model.series[0].points.forEach((point, index) => {
        point.detail = player.tips.get(player.match.config.data.datasets[0].data[index].tooltipId) || "";
      });
      model.references = [{ value: 0, label: "0%" }];
      model.onSelect = (index) => {
        selectedRound = index;
        roundSelect.value = String(index);
        refreshEvents();
      };
      const info = createElement("div", "md3c-player-heading");
      if (player.photo) appendDataImage(info, player.photo, "md3c-avatar", "");
      const copy = createElement("div");
      copy.append(createElement("h3", "", player.name), createElement("p", "md3c-caption", player.team + " · Total swing " + player.total));
      info.append(copy);
      resultReplaceCharts(matchPlot, info, resultPlot(model));
      swing.dataset.player = player.name;
      refreshEvents();
    };
    const playerSelect = createSelect({ className: "md3c-select", label: "Player", items: players.map((player, index) => ({ value: index, label: player.name, supporting: player.team + " · " + player.total })), value: 0, onChange: (value) => {
      selectedPlayer = Number(value);
      refreshPlayer();
    } });
    playerSelect.classList.add("md3c-player-select");
    tools.append(playerSelect, roundSelect);
    swing.append(tools, plots);
    container.append(swing);
    refreshPlayer();
    swing.dataset.playerCount = String(players.length);
    swing.dataset.eventChartCount = String(players.reduce((sum, player) => sum + player.rounds.length, 0));
  }
  const matrices = Array.from(source.querySelectorAll(".killmatrix-content table"));
  if (matrices.length) {
    const card = createMetricCard({ title: "Kill matrix", description: "Row player kills : column player kills. Colour shows the duel advantage." });
    const slot = createElement("div", "md3c-matrix-slot");
    const render = (index) => {
      const native = matrices[index], table = createTable({ className: "md3c-matrix" }), head = createElement("thead"), body = createElement("tbody");
      Array.from(native.rows).forEach((row, rowIndex) => {
        const tr = createElement("tr");
        Array.from(row.cells).forEach((cell, columnIndex) => {
          const td = createElement(rowIndex === 0 || columnIndex === 0 ? "th" : "td");
          if (!rowIndex || !columnIndex) {
            const link = cell.querySelector("a[href]");
            td.append(link ? dataAnchor(link.getAttribute("href"), "", nodeText(link)) : createElement("span", "", "vs."));
            td.scope = rowIndex ? "row" : "col";
          } else {
            const a = Number(sourceText(cell, [".team2-player-score"])), b = Number(sourceText(cell, [".team1-player-score"]));
            td.textContent = a + " : " + b;
            td.title = cell.title;
            td.dataset.advantage = a > b ? "row" : a < b ? "column" : "even";
          }
          tr.append(td);
        });
        (rowIndex ? body : head).append(tr);
      });
      table.append(head, body);
      const scroll = createElement("div", "md3ms-table-scroll");
      scroll.append(table);
      slot.replaceChildren(scroll);
    };
    card.append(createFilterSet({ label: "Kill matrix", items: [{ label: "All", value: "0", selected: true }, { label: "First kills", value: "1" }, { label: "AWP kills", value: "2" }], onSelect: (value) => render(Number(value)) }), slot);
    render(0);
    container.append(card);
  }
  const profiles = Array.from(source.querySelectorAll(".player-overview .highlighted-player"));
  if (profiles.length) {
    const card = createMetricCard({ title: "Player performance overview", description: "All seven metrics use HLTV’s relative scale. The dashed 1.00 line is the average; labels retain the actual metric values." });
    const grid = createElement("div", "md3c-profile-grid");
    profiles.forEach((native) => {
      const record = registry.read(native.querySelector("[data-chartjs-config]"));
      if (!record) return;
      const profile = createElement("article", "md3c-profile");
      const identity = createElement("header", "md3c-player-heading");
      const image = sourceImage(native, ".picture", 80);
      if (image) appendDataImage(identity, image, "md3c-avatar", "");
      const link = native.querySelector(".headline a[href]");
      const nick = sourceText(link, [".player-nick"]) || sourceText(link, [".smartphone-only"]) || nodeText(link);
      identity.append(dataAnchor(link?.getAttribute("href"), "md3c-player-name", nick));
      const model = resultConfigModel(record, nick + " metrics");
      model.compact = true;
      model.references = [{ value: 1, label: "Avg 1.00" }];
      model.series[0].name = nick;
      profile.append(identity, resultPlot(model));
      grid.append(profile);
    });
    card.append(grid);
    container.append(card);
  }
  registry.records.filter((record) => !registry.used.has(record)).forEach((record) => {
    container.append(resultPlot(resultConfigModel(record, "Additional performance chart")));
    registry.used.add(record);
  });
  container.dataset.sourceCharts = String(registry.records.length);
  container.dataset.mappedCharts = String(registry.used.size);
  container.dataset.profileCount = String(profiles.length);
}
export {
  renderPerformanceData
};
