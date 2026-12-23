import { createTableCell } from "../../../collections/table.js";
import { createElement } from "../../../foundation/element.js";
import { buildPlayerTeamHistory } from '../player-team-history.js';
import { dataAnchor } from '../../../navigation/link.js';
import { safeProfileHref } from "../model.js";
import { sourceImage, sourceText } from "../../../../data/source.js";
import { setPortraitTeam } from "../../../media/player-portrait.js";
import { appendPlayerPortrait } from "../../../media/portrait-placeholder.js";
import { appendDataImage, appendPlayerFlag } from "../../../media/image.js";

// The original full-card SVG is decorative. Only render the portrait and badges.
export function buildTeammates(source) {
  const grid = createElement("div", "md3p-teammates");
  setPortraitTeam(grid, source, source.querySelector(".teammate-team-logo"));
  for (const player of source.querySelectorAll(".teammate")) {
    const name = sourceText(player, [".teammate-nick"]);
    const rating = sourceText(player, [".teammate-rating"]);
    const href = player.hasAttribute("href") && safeProfileHref(player.getAttribute("href"));
    const card = href ? dataAnchor(href, "md3p-teammate") : createElement("div", "md3p-teammate");
    const art = createElement("div", "md3p-teammate-art md3-portrait-backdrop");
    const portrait = sourceImage(player, ".teammate-bodyshot, .teammate-square, .teammate-silhouette, .teammate-image img", 320);
    appendPlayerPortrait(art, portrait, "md3p-teammate-photo");
    const crest = appendDataImage(art, sourceImage(player, ".teammate-team-logo", 64), "md3p-teammate-team-logo md3-portrait-crest");
    const label = createElement("div", "md3p-teammate-label");
    const flag = appendPlayerFlag(label, sourceImage(player, ".flag", 30), "md3p-teammate-flag");
    for (const icon of [crest, flag]) icon?.addEventListener("error", () => icon.remove(), { once: true });
    const nickname = createElement("strong", "", name || "—");
    if (name) nickname.title = name;
    label.append(nickname);
    if (rating) label.append(createElement("span", "", rating));
    card.append(art, label);
    grid.append(card);
  }
  return grid;
}

// Several stints can belong to the same team. Match the entire date-filtered
// stats URL so a role change is attached to the correct stint.
function roleHistoryByStint(panel) {
  const periods = new Map();
  for (const row of panel?.querySelectorAll("tr.team") || []) {
    const stats = row.querySelector('a[href*="/stats/"]');
    if (!stats) continue;
    const history = createElement("details", "md3p-role-history");
    history.append(createElement("summary", "", "Role history"));
    for (let part = row.nextElementSibling; part?.matches(".team-detail,[data-team-detail]"); part = part.nextElementSibling) {
      const link = part.querySelector('a[href^="/stats/"]');
      if (!link) continue;
      const roles = Array.from(part.querySelectorAll(".player-status"), status =>
        Array.from(status.childNodes).filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join("").trim()
      ).filter(Boolean);
      const period = part.cells[0]?.textContent.trim();
      const action = dataAnchor(link.getAttribute("href"), "md3p-role-stats");
      action.append(createElement("strong", "", roles.join(" · ") || "Stats"), createElement("span", "", period));
      action.setAttribute("aria-label", [...roles, period, "Stats"].filter(Boolean).join(" · "));
      history.append(action);
    }
    if (history.childElementCount > 1) periods.set(stats.href, history);
  }
  return periods;
}

function decoratePlayerTeamsPanel({ isPlayerTeamsPanel, content, sourcePanel }) {
  if (!isPlayerTeamsPanel) return;
  const cards = Array.from(content.querySelectorAll(".md3p-panel-batch > .md3p-data-card"));
  const summary = cards.find((card) => /team stats for/i.test(card.querySelector(".md3p-data-heading")?.textContent || ""));
  if (summary) {
    summary.classList.add("md3p-player-team-summary");
    const metrics = summary.querySelector(".md3p-data-grid");
    metrics?.classList.add("md3p-player-team-metrics");
    Array.from(metrics?.children || []).forEach((metric) => {
      metric.classList.add("md3p-player-team-metric");
      metric.children[0]?.classList.add("md3p-player-team-value");
      metric.children[1]?.classList.add("md3p-player-team-label");
    });
  }
  const breakdown = cards.find((card) => /breakdown of .*teams/i.test(card.querySelector(".md3p-data-heading")?.textContent || ""));
  if (!breakdown) return;
  breakdown.classList.add("md3p-player-team-breakdown");
  const rankingsHeading = Array.from(breakdown.querySelectorAll(".md3p-data-div")).find((node) => {
    const labels = Array.from(node.children).map((child) => child.textContent.replace(/\s+/g, " ").trim()).filter(Boolean);
    return labels.length === 2 && labels.join(" ") === "Teams Rankings";
  });
  if (rankingsHeading) {
    rankingsHeading.classList.add("md3p-player-team-rankings-heading");
    Array.from(rankingsHeading.children).forEach((label) => label.classList.add("md3p-player-team-rankings-label"));
  }
  const table = breakdown.querySelector(".md3p-data-semantic-table");
  const tableWrap = table?.closest(".md3p-data-table-wrap");
  const headerRow = table?.tHead?.rows?.[0] || table?.querySelector("tr") || null;
  const bodyRows = Array.from(table?.tBodies?.[0]?.rows || []).filter((row) => row !== headerRow);
  if (table && tableWrap) {
    tableWrap.classList.add("md3p-player-team-table-wrap");
    table.classList.add("md3p-player-team-table");
    if (headerRow) {
      headerRow.classList.add("md3p-player-team-table-heading-row");
      if (headerRow.cells.length === 3) {
        const statsHeading = createTableCell({ tag: "th", className: "", label: void 0 });
        statsHeading.scope = "col";
        statsHeading.textContent = "Stats";
        statsHeading.className = "md3p-player-team-stats-heading";
        headerRow.append(statsHeading);
      }
    }
    const roleHistory = roleHistoryByStint(sourcePanel);
    bodyRows.forEach((row) => {
      row.classList.add("md3p-player-team-row");
      let cells = Array.from(row.cells);
      if (cells.length === 3 && cells[2]?.querySelector('.md3p-data-link[href*="/stats/"]')) {
        const emptyTrophyCell = createTableCell({ tag: "td", className: "", label: void 0 });
        emptyTrophyCell.className = "md3p-data-node md3p-data-td md3p-player-team-trophy-cell is-empty";
        emptyTrophyCell.append(createElement("span", "md3p-player-team-no-trophies", "No trophies"));
        row.insertBefore(emptyTrophyCell, cells[2]);
        cells = Array.from(row.cells);
      }
      cells[0]?.classList.add("md3p-player-team-period");
      const teamCell = cells[1];
      teamCell?.classList.add("md3p-player-team-identity-cell");
      const teamLink = teamCell?.querySelector(".md3p-data-link");
      teamLink?.classList.add("md3p-player-team-link");
      // On narrow screens the native name is hidden and only the logo survives.
      const logo = teamLink?.querySelector("img");
      if (logo && !teamLink.textContent.trim()) {
        teamLink.append(createElement("span", "", logo.alt || logo.title));
      }
      teamCell?.querySelectorAll(".md3p-data-team-logo").forEach((image) => image.classList.add("md3p-player-team-logo"));
      const trophyCell = cells[2];
      trophyCell?.classList.add("md3p-player-team-trophy-cell");
      const trophyLinks = Array.from(trophyCell?.querySelectorAll("a.md3p-data-link[href]") || []).filter((link) => link.querySelector(".md3p-data-image") && !/\/stats\//i.test(link.getAttribute("href") || ""));
      if (trophyLinks.length) {
        const trophyList = document.createElement("div");
        trophyList.className = "md3p-player-team-trophies";
        trophyLinks.forEach((link) => {
          const image = link.querySelector(".md3p-data-image");
          const trophyName = (image?.alt || link.getAttribute("aria-label") || link.title || link.textContent || "").replace(/\s+/g, " ").trim();
          link.classList.add("md3p-player-team-trophy");
          if (trophyName) {
            link.setAttribute("aria-label", trophyName);
            link.title = trophyName;
            if (!link.querySelector(".md3p-player-team-trophy-name")) {
              link.append(createElement("span", "md3p-player-team-trophy-name", trophyName));
            }
          }
          image?.classList.add("md3p-player-team-trophy-image");
          trophyList.append(link);
        });
        trophyCell.replaceChildren(trophyList);
      }
      const statsCell = cells.at(-1);
      statsCell?.classList.add("md3p-player-team-stats-cell");
      statsCell?.querySelector(".md3p-data-link")?.classList.add("md3p-player-team-stats-link");
      const history = roleHistory.get(statsCell?.querySelector('a[href*="/stats/"]')?.href);
      if (history) cells[0].append(history);
    });
  }
  const timelineCard = content.querySelector('.md3p-career-history')?.closest('.md3p-data-card');
  timelineCard?.classList.add('md3p-data-card-wide');
  if (!content.querySelector('.md3p-career-history') && sourcePanel) {
    const history = buildPlayerTeamHistory(sourcePanel);
    if (history) {
      const card = createElement('section', 'md3p-data-card md3p-data-card-wide');
      card.append(createElement('h3', 'md3p-data-heading', 'Team timeline'), history);
      (content.querySelector('.md3p-panel-batch') || content).append(card);
    }
  }
}
export { decoratePlayerTeamsPanel };
