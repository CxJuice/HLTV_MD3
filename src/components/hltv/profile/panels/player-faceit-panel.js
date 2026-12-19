import { createElement } from "../../../foundation/element.js";
function decoratePlayerFaceitPanel({ isPlayerFaceitPanel, content }) {
  if (!isPlayerFaceitPanel) return;
  const headings = Array.from(content.querySelectorAll(".md3p-data-node:is(h2,h3,h4),.md3p-data-heading"));
  const makeCardAroundHeading = (heading, className) => {
    if (!heading) return null;
    const existing = heading.closest(`.${className}`);
    if (existing) return existing;
    const next = heading.nextElementSibling;
    if (!next) return heading.parentElement;
    const card = createElement("section", `md3p-data-card ${className}`);
    heading.parentElement.insertBefore(card, heading);
    card.append(heading, next);
    return card;
  };
  const summaryHeading = headings.find((heading) => /^all time stats for\b/i.test(heading.textContent.replace(/\s+/g, " ").trim()));
  const summary = makeCardAroundHeading(summaryHeading, "md3p-player-faceit-summary");
  summaryHeading?.classList.add("md3p-data-heading");
  const metrics = summary?.querySelector(".md3p-data-grid");
  metrics?.classList.add("md3p-player-faceit-metrics");
  Array.from(metrics?.children || []).forEach((metric) => {
    metric.classList.add("md3p-player-faceit-metric");
    metric.children[0]?.classList.add("md3p-player-faceit-value");
    metric.children[1]?.classList.add("md3p-player-faceit-label");
  });
  const activeHeading = headings.find((heading) => /active FPL season/i.test(heading.textContent || ""));
  const history = makeCardAroundHeading(activeHeading, "md3p-player-faceit-history");
  activeHeading?.classList.add("md3p-data-heading");
  history?.querySelectorAll(".md3p-data-node").forEach((node) => {
    if (!node.children.length && /no stats for the active FPL season/i.test(node.textContent || "")) node.classList.add("md3p-player-faceit-empty");
  });
  const historicalHeadings = Array.from(content.querySelectorAll(".md3p-data-node:is(h2,h3,h4),.md3p-data-heading")).filter((heading) => /^Historic FPL\b/i.test(heading.textContent.replace(/\s+/g, " ").trim()));
  historicalHeadings.forEach((heading) => {
    heading.classList.add("md3p-data-heading", "md3p-player-faceit-subheading");
    let section = heading.parentElement;
    while (section && section !== content && !section.querySelector(".md3p-data-table-wrap,.md3p-data-table")) section = section.parentElement;
    if (!section || section === content) return;
    section.classList.add("md3p-data-card", "md3p-player-faceit-history-section", "md3p-player-faceit-season-section");
    section.querySelectorAll(".md3p-data-table-wrap,.md3p-data-table").forEach((tableWrap) => {
      tableWrap.classList.add("md3p-player-faceit-table-component");
      tableWrap.querySelector(".md3p-data-semantic-table")?.classList.add("md3p-player-faceit-table");
    });
  });
}
export {
  decoratePlayerFaceitPanel
};
