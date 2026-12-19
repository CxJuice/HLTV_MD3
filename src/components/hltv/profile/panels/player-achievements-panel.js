import { createElement } from "../../../foundation/element.js";
import { createTableCell } from "../../../collections/table.js";
function decoratePlayerAchievementsPanel({ isPlayerAchievementsPanel, content }) {
  if (!isPlayerAchievementsPanel) return;
  const headings = Array.from(content.querySelectorAll(".md3p-data-node:is(h2,h3,h4),.md3p-data-heading"));
  const summaryHeading = headings.find((heading) => /^(?:Major|LAN) achievements for\b/i.test(heading.textContent.replace(/\s+/g, " ").trim()));
  const breakdownHeading = headings.find((heading) => /^Breakdown of .*achievements/i.test(heading.textContent.replace(/\s+/g, " ").trim()));
  const wrapHeadingAndNext = (heading, className) => {
    if (!heading) return null;
    let card = heading.parentElement?.closest(".md3p-data-card");
    if (card && card.querySelectorAll(".md3p-data-heading").length === 1) {
      card.classList.add(className);
      return card;
    }
    const next = heading.nextElementSibling;
    if (!next) return heading.parentElement;
    card = createElement("section", `md3p-data-card ${className}`);
    heading.parentElement.insertBefore(card, heading);
    card.append(heading, next);
    return card;
  };
  const summary = wrapHeadingAndNext(summaryHeading, "md3p-player-achievement-summary");
  summaryHeading?.classList.add("md3p-data-heading");
  const metricContainer = summaryHeading?.nextElementSibling || summary?.querySelector(".md3p-data-grid")?.parentElement;
  const metrics = metricContainer?.matches(".md3p-data-grid") ? metricContainer : metricContainer?.querySelector(".md3p-data-grid");
  metrics?.classList.add("md3p-player-achievement-metrics");
  Array.from(metrics?.children || []).forEach((metric) => {
    metric.classList.add("md3p-player-achievement-metric");
    metric.children[0]?.classList.add("md3p-player-achievement-value");
    metric.children[1]?.classList.add("md3p-player-achievement-label");
  });
  const breakdown = wrapHeadingAndNext(breakdownHeading, "md3p-player-achievement-breakdown");
  breakdownHeading?.classList.add("md3p-data-heading");
  const table = (breakdown || content).querySelector(".md3p-achievement-table");
  const tableWrap = table?.closest(".md3p-achievement-table-component");
  const headerRow = table?.tHead?.rows?.[0] || null;
  if (!table || !tableWrap) return;
  tableWrap.classList.add("md3p-player-achievement-table-component");
  table.classList.add("md3p-player-achievement-table");
  if (headerRow && headerRow.cells.length === 3 && !Array.from(headerRow.cells).some((cell) => /^stats$/i.test(cell.textContent.trim()))) {
    const statsHeading = createTableCell({ tag: "th", className: "", label: void 0 });
    statsHeading.scope = "col";
    statsHeading.textContent = "Stats";
    statsHeading.className = "md3p-data-node md3p-data-th md3p-player-achievement-stats-heading";
    headerRow.append(statsHeading);
  }
  Array.from(table.tBodies?.[0]?.rows || []).forEach((row) => {
    row.classList.add("md3p-player-achievement-row");
    const cells = Array.from(row.cells);
    cells[0]?.classList.add("md3p-player-achievement-placement-cell");
    const medal = cells[0]?.dataset.medal;
    if (medal) {
      const placement = createElement("span", "md3p-medal", cells[0].textContent.trim());
      placement.dataset.medal = medal;
      cells[0].replaceChildren(placement);
    }
    cells[1]?.classList.add("md3p-player-achievement-team-cell");
    cells[2]?.classList.add("md3p-player-achievement-tournament-cell");
    cells[3]?.classList.add("md3p-player-achievement-stats-cell");
    const teamLink = cells[1]?.querySelector("a.md3p-data-link");
    teamLink?.classList.add("md3p-player-achievement-team-link");
    teamLink?.querySelector(".md3p-data-div")?.classList.add("md3p-player-achievement-team-logo-wrap");
    teamLink?.querySelectorAll("img").forEach(image => image.classList.add("md3p-player-achievement-team-logo"));
    cells[2]?.querySelector("a.md3p-data-link")?.classList.add("md3p-player-achievement-tournament-link");
    cells[3]?.querySelector("a.md3p-data-link")?.classList.add("md3p-player-achievement-stats-link");
  });
}
export {
  decoratePlayerAchievementsPanel
};
