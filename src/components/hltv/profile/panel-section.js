import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { renderProfileDataNode } from "./data-node.js";

export function sectionTitle(child) {
  const headingSource = child.matches("h1,h2,h3") ? child : child.querySelector(":scope > h1, :scope > h2, :scope > h3") || child;
  return headingSource.textContent.replace(/\s+/g, " ").trim();
}

export function buildPanelSection(child, budget, { isHeading, isStickerSection, isRosterPanel, isRosterToolbarHeading }) {
  const section = createCard({ tag: "section", className: "md3p-data-card", label: void 0 });
  if (isStickerSection) section.classList.add("md3p-data-card-wide");
  if (isHeading) {
    const title = sectionTitle(child);
    if (isRosterPanel && /^roster timeline\b/i.test(title)) section.classList.add("md3p-roster-timeline-card");
    if (isRosterPanel && /^transfers\b/i.test(title)) section.classList.add("md3p-roster-transfers-card");
    if (isRosterToolbarHeading) {
      const renderedToolbar = renderProfileDataNode(child, budget);
      if (renderedToolbar) section.append(renderedToolbar);
    } else if (title) section.append(createElement("h3", "md3p-data-heading", title));
    const subheading = isRosterToolbarHeading ? null : child.querySelector(":scope > .sub-headline,:scope > .teammates-rating-note");
    const subheadingText = subheading?.textContent.replace(/\s+/g, " ").trim();
    if (subheadingText) section.append(createElement("p", "md3p-data-subheading", subheadingText));
    const actions = isRosterToolbarHeading ? [] : Array.from(child.querySelectorAll("a[href]")).filter((link) => !link.closest("h1,h2,h3")).map((link) => renderProfileDataNode(link, budget)).filter(Boolean);
    if (actions.length) actions.forEach((action) => section.append(action));
  } else {
    const rendered = renderProfileDataNode(child, budget);
    if (rendered) section.append(rendered);
  }
  return section;
}

export function appendPanelItem(section, child, budget, isRosterPanel) {
  const galleryBudgetLimit = child.matches(".gallery-grid") ? Math.min(240, budget.remaining) : 0;
  const childBudget = galleryBudgetLimit ? { remaining: galleryBudgetLimit, images: 12, backgroundChecks: budget.backgroundChecks } : budget;
  const rendered = renderProfileDataNode(child, childBudget);
  if (isRosterPanel && section.classList.contains("md3p-roster-transfers-card") && rendered instanceof Element) {
    const text = child.textContent.replace(/\s+/g, " ").trim();
    const eventCount = (text.match(/transfers from|is benched on|parts ways with/gi) || []).length;
    if (eventCount === 1 && text.length <= 480) rendered.classList.add("md3p-roster-transfer-entry");
  }
  if (galleryBudgetLimit) budget.remaining = Math.max(0, budget.remaining - (galleryBudgetLimit - childBudget.remaining));
  if (rendered?.matches?.(".md3p-data-table,.md3p-profile-match-list") || rendered?.querySelector?.(".md3p-data-table,.md3p-profile-match-list")) {
    section.classList.add("md3p-data-card-wide");
  }
  if (rendered) section.append(rendered);
}

export function decorateRecentMatches(content) {
  content.querySelectorAll(".md3p-data-card .md3p-data-grid > a.md3p-data-link").forEach((match) => {
    match.classList.add("md3p-recent-match");
    const result = match.lastElementChild;
    if (!result) return;
    result.classList.add("md3p-recent-match-result");
    const resultText = result.textContent.replace(/\s+/g, " ").trim().toLowerCase();
    result.classList.toggle("is-win", /\bwon\b/.test(resultText));
    result.classList.toggle("is-loss", /\blost\b/.test(resultText));
  });
}
