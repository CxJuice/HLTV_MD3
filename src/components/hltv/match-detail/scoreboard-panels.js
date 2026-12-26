import { createElement } from "../../foundation/element.js";
import { nodeText } from "../../foundation/text.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { createListItem } from "../../collections/list-item.js";
import { createList } from "../../collections/list.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { liveRatingRows, setLiveRatingCell } from "./live-rating.js";

function copyImage(sourceNode, className, maxWidth) {
  const data = sourceImage(sourceNode, null, maxWidth);
  if (!data) return null;
  const image = createElement("img", className);
  image.src = data.src;
  image.alt = "";
  image.loading = "lazy";
  image.decoding = "async";
  return image;
}

const statLabels = [
  ["weaponCell", "Weapon"],
  ["hpCell", "Health"],
  ["armorCell", "Armor"],
  ["moneyCell", "Money"],
  ["killCell", "K"],
  ["assistCell", "A"],
  ["deathCell", "D"],
  ["adrCell", "ADR"]
];

function tableLabel(cell) {
  const match = statLabels.find(([name]) => cell.classList.contains(name));
  return match?.[1] || nodeText(cell) || cell.getAttribute("aria-label") || cell.title || "Stat";
}

function buildStatCell(field, sourceCell) {
  const cell = createTableCell({ tag: "td", className: "", label: void 0 });
  if (!sourceCell) return cell;
  Array.from(sourceCell.querySelectorAll("img")).filter((image) => !/blank\.png(?:[?#]|$)/i.test(image.currentSrc || image.getAttribute("src") || "")).slice(0, 2).forEach((image) => {
    const rendered = copyImage(image, "md3md-stat-icon", 44);
    if (rendered) cell.append(rendered);
  });
  const value = nodeText(sourceCell);
  if (field.classList.contains("hpCell") && value) {
    const health = Number.parseFloat(value);
    const meter = createElement("span", "md3md-health");
    meter.setAttribute("role", "progressbar");
    meter.setAttribute("aria-label", "Health");
    meter.setAttribute("aria-valuemin", "0");
    meter.setAttribute("aria-valuemax", "100");
    if (Number.isFinite(health)) {
      const bounded = Math.max(0, Math.min(100, health));
      meter.setAttribute("aria-valuenow", String(bounded));
      const fill = createElement("span", "md3md-health-fill");
      fill.style.width = bounded + "%";
      meter.append(fill);
    }
    cell.append(createElement("span", "md3md-health-value", value), meter);
  } else if (value) {
    cell.append(createElement("span", "md3md-stat-value", value));
  }
  return cell;
}

function buildTeamScoreTable(sourceTable) {
  const rows = Array.from(sourceTable.rows || []);
  if (!rows.length) return null;
  const headerCells = Array.from(rows[0].cells || []);
  const teamCell = headerCells[0];
  const fields = headerCells.slice(1);
  const rating = liveRatingRows(sourceTable);
  const panel = createElement("section", "md3md-team-score-panel");
  const teamHeader = createElement("header", "md3md-team-score-header");
  const logo = copyImage(teamCell?.querySelector("img"), "md3md-team-score-logo", 48);
  if (logo) teamHeader.append(logo);
  teamHeader.append(createElement("h3", "md3md-team-score-name", nodeText(teamCell) || "Team"));
  panel.append(teamHeader);
  const scroller = createElement("div", "md3md-live-table-scroll");
  const table = createTable({ className: "md3md-live-table" });
  const thead = createElement("thead");
  const heading = createElement("tr");
  heading.append(createTableCell({ tag: "th", className: "md3md-player-heading", label: "Player" }));
  fields.forEach((cell) => heading.append(createTableCell({ tag: "th", className: "", label: tableLabel(cell) })));
  if (rating) setLiveRatingCell(heading);
  thead.append(heading);
  table.append(thead);
  const tbody = createElement("tbody");
  rows.slice(1, 7).forEach((sourceRow) => {
    const cells = Array.from(sourceRow.cells || []).filter((cell) => !cell.classList.contains("defuseKit"));
    if (!cells.length) return;
    const row = createElement("tr");
    row.append(createTableCell({ tag: "th", className: "md3md-player-cell", label: nodeText(cells[0]) || "Player" }));
    fields.forEach((field, index) => {
      row.append(buildStatCell(field, cells[index + 1]));
    });
    if (rating) setLiveRatingCell(row, rating(sourceRow));
    tbody.append(row);
  });
  table.append(tbody);
  scroller.append(table);
  panel.append(scroller);
  return panel;
}

function buildRoundHistory(scoreboardData) {
  const sourceHistory = scoreboardData?.querySelector(".roundHistory");
  if (!sourceHistory) return null;
  const sourceLines = Array.from(sourceHistory.querySelectorAll(".roundHistoryLine"));
  if (!sourceLines.length) return null;
  const panel = createElement("section", "md3md-live-panel md3md-round-history");
  panel.append(createElement("h3", "md3md-live-title", "Round history"));
  const lines = createElement("div", "md3md-history-lines");
  sourceLines.forEach((sourceLine) => {
    const isCt = /SideCT/i.test(sourceLine.className);
    const line = createElement("div", "md3md-history-line" + (isCt ? " is-ct" : " is-t"));
    line.append(createElement("span", "md3md-history-side", isCt ? "CT" : "T"));
    const dots = createElement("div", "md3md-round-dots");
    Array.from(sourceLine.querySelectorAll(":scope > .historyIcon")).slice(0, 24).forEach((sourceRound, index) => {
      const dot = createElement("span", "md3md-round-dot");
      const icon = copyImage(sourceRound.querySelector("img"), "md3md-round-icon", 22);
      if (icon) dot.append(icon);
      dot.title = "Round " + (index + 1) + " · " + (isCt ? "Counter-Terrorist" : "Terrorist");
      dots.append(dot);
    });
    line.append(dots);
    lines.append(line);
  });
  panel.append(lines);
  return panel;
}

function buildGameLog(sourceLog) {
  if (!sourceLog) return null;
  const panel = createElement("section", "md3md-live-panel md3md-game-log");
  panel.append(createElement("h3", "md3md-live-title", "Game log"));
  const mapSource = sourceLog.querySelector(".gamelog-2d-mini-map-map");
  if (mapSource) {
    const map = createElement("figure", "md3md-minimap");
    const image = copyImage(mapSource, "md3md-minimap-image", 640);
    if (image) {
      image.alt = "Tactical minimap";
      map.append(image);
      panel.append(map);
    }
  }
  const events = createList({ tag: "ol", className: "md3md-event-list" });
  Array.from(sourceLog.querySelectorAll(".gamelogBox")).slice(-60).forEach((sourceEvent) => {
    const roundEnd = sourceEvent.classList.contains("winnerCT") || sourceEvent.classList.contains("winnerTERRORIST");
    const roundStart = sourceEvent.classList.contains("roundStart");
    const event = createListItem({ className: "md3md-event" + (roundEnd ? " is-round-end" : "") + (roundStart ? " is-round-start" : "") });
    event.append(createElement("span", "md3md-event-copy", nodeText(sourceEvent) || "Match event"));
    const images = Array.from(sourceEvent.querySelectorAll("img")).filter((image) => {
      const src = image.currentSrc || image.getAttribute("src") || "";
      return /\/scoreboard\/weapons\//i.test(src) && !/blank\.png(?:[?#]|$)/i.test(src);
    });
    if (images.length) {
      const icons = createElement("span", "md3md-event-icons");
      images.slice(0, 3).forEach((sourceIcon) => {
        const icon = copyImage(sourceIcon, "md3md-event-icon", 42);
        if (icon) icons.append(icon);
      });
      if (icons.childElementCount) event.append(icons);
    }
    events.append(event);
  });
  if (events.childElementCount) panel.append(events);
  return panel;
}

function buildWinProbability(source, sourceMeter) {
  if (!sourceMeter) return null;
  const sourceTeams = Array.from(sourceMeter.querySelectorAll(".win-o-meter-team")).slice(0, 2);
  const lines = Array.from(sourceMeter.querySelectorAll(".win-o-meter-line"));
  const valueAt = (index) => nodeText(sourceTeams[index]).match(/\d+(?:\.\d+)?%/)?.[0] || "—";
  const names = [
    sourceText(source, [".team1-gradient .teamName"]) || "Team 1",
    sourceText(source, [".team2-gradient .teamName"]) || "Team 2"
  ];
  const widthAt = (name) => Number.parseFloat(lines.find((line) => line.classList.contains(name))?.style.width || "0") || 0;
  const panel = createElement("section", "md3md-live-panel md3md-win-probability");
  panel.append(createElement("h3", "md3md-live-title", "Live win probability"));
  const bar = createElement("div", "md3md-probability-bar");
  [[widthAt("team1"), "team-one"], [widthAt("ot"), "overtime"], [widthAt("team2"), "team-two"]].forEach(([width, kind]) => {
    if (width <= 0) return;
    const segment = createElement("span", "md3md-probability-segment " + kind);
    segment.style.flexBasis = Math.max(0, Math.min(100, width)) + "%";
    bar.append(segment);
  });
  panel.append(bar);
  const labels = createElement("div", "md3md-probability-labels");
  [0, 1].forEach((index) => {
    const item = createElement("div", "md3md-probability-team");
    const sourceLogo = sourceTeams[index]?.querySelector("img");
    const logo = copyImage(sourceLogo, "md3md-probability-logo", 48);
    if (logo) item.append(logo);
    const sourceTeamName = sourceLogo?.getAttribute("title")?.trim() || sourceLogo?.getAttribute("alt")?.trim() || names[index];
    item.append(createElement("span", "md3md-probability-name", sourceTeamName), createElement("strong", "md3md-probability-value", valueAt(index)));
    labels.append(item);
  });
  const overtimeLine = sourceMeter.querySelector(".win-o-meter-line-container .ot");
  const overtimeParts = Array.from(overtimeLine?.querySelectorAll('.team-offset') || []).map(nodeText).filter(Boolean);
  const overtime = overtimeParts.length ? overtimeParts.join(' · ') : nodeText(overtimeLine);
  if (overtime) labels.append(createElement("span", "md3md-overtime-value", overtime));
  panel.append(labels);
  return panel;
}

export function renderScoreboardPanels(content, source, scoreboardData, gameLog, winMeter) {
  const fragment = document.createDocumentFragment();
  const topbar = scoreboardData?.querySelector(".topbarBg");
  const round = nodeText(topbar?.querySelector(".round"));
  const score = nodeText(topbar?.querySelector(".score"));
  const timer = nodeText(topbar?.querySelector(".time"));
  const meta = createElement("div", "md3md-round-summary");
  if (round) meta.append(createElement("span", "md3md-round-number", round));
  if (score) meta.append(createElement("strong", "md3md-round-score", score));
  if (timer) meta.append(createElement("span", "md3md-round-time", timer));
  if (meta.childElementCount) fragment.append(meta);
  const liveTables = Array.from(scoreboardData?.querySelectorAll("table.team") || []);
  const teams = createElement("div", "md3md-team-score-grid");
  liveTables.slice(0, 2).forEach((table) => {
    const panel = buildTeamScoreTable(table);
    if (panel) teams.append(panel);
  });
  if (teams.childElementCount) fragment.append(teams);
  const historyPanel = buildRoundHistory(scoreboardData);
  if (historyPanel) fragment.append(historyPanel);
  const lowerPanels = createElement("div", "md3md-live-secondary-grid");
  const gameLogPanel = buildGameLog(gameLog);
  const probabilityPanel = buildWinProbability(source, winMeter);
  if (gameLogPanel) lowerPanels.append(gameLogPanel);
  if (probabilityPanel) lowerPanels.append(probabilityPanel);
  if (lowerPanels.childElementCount) fragment.append(lowerPanels);
  content.replaceChildren(fragment);
}
