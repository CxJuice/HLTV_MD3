import { createElement } from "../../foundation/element.js";
import { createCardHeader } from "../../containment/card-header.js";
import { attachExpansion } from "../../containment/expansion.js";

export function createEventHeader(title) {
  const header = createCardHeader({ title });
  header.classList.add("md3ed-card-header");
  header.querySelector("h2").classList.add("md3ed-card-title");
  return header;
}

export function createEventSection(title, className = "") {
  const section = createElement("section", `md3ed-card ${className}`.trim());
  section.append(createEventHeader(title));
  return section;
}

export function prepareEventCard(card) {
  const title = card.querySelector(":scope > h2");
  if (title) {
    title.replaceWith(createEventHeader(title.textContent));
  } else {
    const cardHeader = card.querySelector(":scope > header");
    if (cardHeader && !cardHeader.classList.contains("md3-card-header")) {
      cardHeader.classList.add("md3-card-header");
      const actions = createElement("span", "md3-card-header-actions");
      Array.from(cardHeader.children).filter((child) => !child.matches("h2,h3")).forEach((child) => actions.append(child));
      cardHeader.append(actions);
    }
  }
  return attachExpansion(card);
}
