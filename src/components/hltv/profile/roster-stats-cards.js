import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { safeProfileHref } from "./model.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { appendProfileTableCellValue } from "./table-cell-value.js";
function buildProfileRosterStatsCards(sourceTable) {
  const headerCells = Array.from(sourceTable?.querySelectorAll("thead tr:first-child th") || []);
  const headers = headerCells.map((cell) => cell.textContent.replace(/\s+/g, " ").trim());
  const rows = Array.from(sourceTable?.querySelectorAll("tbody tr") || []).filter((row) => row.cells.length);
  if (!rows.length) return null;
  const cards = createElement("div", "md3p-roster-mobile-cards");
  cards.setAttribute("role", "list");
  rows.forEach((row) => {
    const cells = Array.from(row.cells);
    const card = createCard({ tag: "article", className: "md3p-roster-stat-card", label: void 0 });
    card.setAttribute("role", "listitem");
    const identity = createElement("div", "md3p-roster-stat-identity");
    identity.append(createElement("span", "md3p-roster-stat-label", headers[0] || "Player"));
    const name = createElement("span", "md3p-roster-stat-name");
    const sourceIdentityLink = cells[0]?.querySelector("a[href]");
    const identityName = sourceIdentityLink?.querySelector(".text-ellipsis,.player-name,.team-name")?.textContent.replace(/\s+/g, " ").trim() || sourceIdentityLink?.textContent.replace(/\s+/g, " ").trim() || "";
    if (sourceIdentityLink && identityName) {
      const identityLink = dataAnchor(safeProfileHref(sourceIdentityLink.getAttribute("href")), "md3p-roster-stat-player");
      const portrait = sourceImage(sourceIdentityLink, 'img[alt^="Image of"],img.player-image,img.coach-image', 48);
      if (portrait) appendDataImage(identityLink, portrait, "md3p-roster-stat-avatar", "");
      identityLink.append(createElement("span", "md3p-roster-stat-player-name", identityName));
      name.append(identityLink);
    } else if (cells[0]) appendProfileTableCellValue(name, cells[0]);
    identity.append(name);
    const statusIndex = headers.findIndex((header) => /^status$/i.test(header));
    if (statusIndex > 0 && cells[statusIndex]) {
      const status = cells[statusIndex].textContent.replace(/\s+/g, " ").trim();
      if (status) identity.append(createElement("span", "md3p-roster-stat-status", status));
    }
    const metrics = createElement("div", "md3p-roster-stat-metrics");
    cells.slice(1).forEach((cell, index) => {
      const header = headers[index + 1] || `Stat ${index + 1}`;
      if (/^status$/i.test(header)) return;
      const metric = createElement("div", "md3p-roster-stat-metric");
      const label = header.replace(/\s+(?:on team|coached|played)$/i, "");
      metric.append(createElement("span", "md3p-roster-stat-label", label));
      const value = createElement("span", "md3p-roster-stat-value");
      const rawValue = cell.textContent.replace(/\s+/g, " ").trim();
      const compactValue = /\btime\b/i.test(header) ? rawValue.replace(/years?/gi, "yr").replace(/months?/gi, "mo").replace(/days?/gi, "d").replace(/([a-z])(?=\d)/gi, "$1 ") : rawValue;
      if (compactValue) {
        value.textContent = compactValue;
        value.title = rawValue;
      } else appendProfileTableCellValue(value, cell);
      metric.append(value);
      metrics.append(metric);
    });
    card.append(identity, metrics);
    cards.append(card);
  });
  return cards;
}
export {
  buildProfileRosterStatsCards
};
