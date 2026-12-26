import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createCard } from "../../containment/card.js";
import { buildRankingLineup } from "./team-card.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { isHiddenThemeVariant } from "../profile/model.js";
import { appendDataImage } from "../../media/image.js";

export function buildValveTeamSummary(source, teamHeader) {
  const teamLine = teamHeader?.querySelector(".teamLine");
  const teamName = sourceText(teamLine, [".name"]) || "Ranked team";
  const rank = sourceText(teamHeader, [".position"]) || "—";
  const rawPoints = sourceText(teamLine, [".points"]);
  const points = rawPoints.match(/\(([^)]*points?)\)/i)?.[1] || rawPoints.replace(/All teams get an additional.*$/i, "").trim();
  const region = sourceText(teamLine, [".region"]);
  const teamLogoSource = Array.from(teamHeader?.querySelectorAll(".team-logo img") || []).find((image) => !isHiddenThemeVariant(image));
  const teamCard = createCard({ tag: "section", className: "md3vd-team-card", label: void 0 });
  teamCard.setAttribute("aria-label", teamName + " ranking summary");
  const identity = createElement("div", "md3vd-team-identity");
  identity.append(createElement("span", "md3vd-rank", rank));
  const teamLogo = sourceImage(teamLogoSource, null, 96);
  if (teamLogo) appendDataImage(identity, teamLogo, "md3vd-team-logo", teamName);
  const teamCopy = createElement("div", "md3vd-team-copy");
  teamCopy.append(createElement("h2", "md3vd-team-name", teamName));
  const meta = createElement("div", "md3vd-team-meta");
  if (points) meta.append(createElement("span", "md3vd-chip", points));
  if (region) meta.append(createElement("span", "md3vd-chip md3vd-region", region));
  teamCopy.append(meta);
  identity.append(teamCopy);
  teamCard.append(identity);
  const lineup = Array.from(source.querySelectorAll(".lineup a[href]"), player => ({
    player, name: sourceText(player, [".nick"]) || player.title || "Player"
  }));
  if (lineup.length) {
    const players = buildRankingLineup(lineup, teamHeader.closest(".ranked-team") || teamHeader, teamLogoSource, teamLogo);
    players.setAttribute("aria-label", "Current team lineup");
    teamCard.append(players);
  }
  return teamCard;
}

function buildMetricCard(sourceGroup) {
  const dataCard = createCard({ tag: "section", className: "md3vd-data-card", label: void 0 });
  const heading = sourceText(sourceGroup, [".standard-headline"]) || "Ranking component data";
  dataCard.append(createElement("h2", "md3vd-data-title", heading));
  const explanation = sourceGroup.querySelector(".detail-explain");
  if (explanation) {
    const help = document.createElement("details");
    help.className = "md3vd-explanation";
    help.append(createElement("summary", "", "How this score is calculated"));
    help.append(createElement("div", "md3vd-explanation-copy", explanation.textContent.replace(/\s+/g, " ").trim()));
    dataCard.append(help);
  }
  const sourceTable = sourceGroup.querySelector("table");
  if (sourceTable) {
    const scroll = createElement("div", "md3vd-table-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", heading + " data table; scroll horizontally for more columns");
    const table = createTable({ className: "md3vd-table" });
    const thead = document.createElement("thead");
    const headerRow = document.createElement("tr");
    Array.from(sourceTable.querySelectorAll("thead th")).forEach((cell) => {
      const th = createTableCell({ tag: "th", className: "", label: cell.textContent.replace(/\s+/g, " ").trim() });
      th.scope = "col";
      headerRow.append(th);
    });
    thead.append(headerRow);
    const tbody = document.createElement("tbody");
    Array.from(sourceTable.querySelectorAll("tbody tr")).forEach((sourceRow) => {
      const row = document.createElement("tr");
      Array.from(sourceRow.cells).forEach((sourceCell) => {
        const cell = createTableCell({ tag: "td", className: "", label: void 0 });
        const cellContent = createElement("span", "md3vd-cell-content");
        const imageSource = Array.from(sourceCell.querySelectorAll("img")).find((image) => !isHiddenThemeVariant(image));
        if (imageSource) {
          const image = sourceImage(imageSource, null, 40);
          if (image) appendDataImage(cellContent, image, "md3vd-table-image", imageSource.alt || "");
        }
        const cellText = sourceCell.textContent.replace(/\s+/g, " ").trim();
        const cellLink = sourceCell.querySelector("a[href]");
        if (cellLink && cellText) cellContent.append(dataAnchor(cellLink.getAttribute("href"), "md3vd-table-link", cellText));
        else if (cellText) cellContent.append(createElement("span", "", cellText));
        if (cellContent.childElementCount) cell.append(cellContent);
        row.append(cell);
      });
      tbody.append(row);
    });
    table.append(thead, tbody);
    scroll.append(table);
    dataCard.append(scroll);
  }
  return dataCard;
}

export function buildValveMetrics(metricSources, groups) {
  const metrics = createElement("nav", "md3vd-metrics");
  metrics.setAttribute("aria-label", "Ranking score components");
  const detailPanel = createElement("div", "md3vd-detail-panel");
  const renderDetail = (index) => {
    const sourceMetric = metricSources[index];
    const sourceGroup = groups[index];
    if (!sourceMetric || !sourceGroup) return;
    sourceMetric.click();
    Array.from(metrics.querySelectorAll(".md3vd-metric")).forEach((button, buttonIndex) => {
      const active = buttonIndex === index;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    detailPanel.replaceChildren(buildMetricCard(sourceGroup));
  };
  metricSources.forEach((metric, index) => {
    const headingNode = metric.querySelector(".detail-head");
    const label = (headingNode?.childNodes[0]?.textContent || sourceText(metric, [".detail-head"])).replace(/\s+/g, " ").trim() || "Component " + (index + 1);
    const score = metric.lastElementChild?.textContent?.replace(/\s+/g, " ").trim() || "—";
    const button = createNativeButton({ className: "md3vd-metric", label: void 0 });
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.append(createElement("span", "md3vd-metric-label", label), createElement("strong", "md3vd-metric-score", score));
    button.addEventListener("click", () => renderDetail(index));
    metrics.append(button);
  });
  return { metrics, detailPanel, renderDetail };
}
