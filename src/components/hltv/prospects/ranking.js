import { createStatus } from "../../communication/status.js";
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { createProspectEntry } from "./entry.js";

export function createProspectRanking(source) {
  const rankSection = createElement("section", "md3pros-section");
  rankSection.setAttribute("aria-label", "Top Prospects ranking");
  const rankHeader = createElement("header", "md3pros-section-header");
  const rankTitle = sourceText(source.querySelector(".prospects-section:not(.prospects-just-missed)"), [".prospects-section-title"]) || "Top 50 prospects";
  const topRows = source.querySelectorAll(".prospects-section:not(.prospects-just-missed) .prospects-entry");
  rankHeader.append(createElement("h2", "md3pros-section-title", rankTitle.startsWith("#") ? "Top 50 prospects" : rankTitle));
  const resultCount = createElement("span", "md3pros-count");
  resultCount.setAttribute("aria-live", "polite");
  const total = topRows.length;
  resultCount.textContent = total + " players";
  rankHeader.append(resultCount);
  const entryGrid = createElement("div", "md3pros-entry-grid");
  const countryCounts = new Map();
  topRows.forEach((row, index) => {
    const { card, country } = createProspectEntry(row, index);
    entryGrid.append(card);
    if (country) countryCounts.set(country, (countryCounts.get(country) || 0) + 1);
  });
  const emptyState = createStatus({ tag: "p", className: "md3pros-empty", label: "No prospects match the selected country.", kind: "status" });
  emptyState.hidden = true;
  rankSection.append(rankHeader, entryGrid, emptyState);

  function filterByCountry(country) {
    const selected = country.toLocaleLowerCase();
    let visibleCount = 0;
    for (const entry of entryGrid.children) {
      entry.hidden = !!selected && entry.dataset.country !== selected;
      if (!entry.hidden) visibleCount++;
    }
    resultCount.textContent = selected ? `Showing ${visibleCount} of ${total}` : `${total} players`;
    emptyState.hidden = visibleCount > 0;
  }
  return { section: rankSection, countryCounts, total, filterByCountry };
}

export function appendMissedProspects(main, missedSource) {
  const missedRows = missedSource?.querySelectorAll(".prospects-entry");
  if (!missedRows?.length) return;
  const missedSection = createElement("section", "md3pros-section");
  missedSection.append(createElement("h2", "md3pros-section-title", sourceText(missedSource, [".prospects-section-title"]) || "Just missed out"));
  const missedGrid = createElement("div", "md3pros-missed-grid");
  missedRows.forEach((row, index) => missedGrid.append(createProspectEntry(row, index, true).card));
  missedSection.append(missedGrid);
  main.append(missedSection);
}
