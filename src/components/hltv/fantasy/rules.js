import { bindDocumentSections } from "../generic/sections.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { renderProfileDataNode } from "../profile/data-node.js";

export function buildFantasyRules(source) {
  const card = createCard({ tag: "section", className: "md3x-card md3fant-rules" });
  const sections = new Map();
  // The original headings remain in the hidden source. Keep the public fragments
  // but scroll to the corresponding visible headings in the rebuilt document.
  for (const node of source.childNodes) {
    if (node.matches?.(".headline")) continue;
    if (node.matches?.(".back-btn")) {
      card.append(dataAnchor("/fantasy", "md3x-action", "Back to Fantasy"));
    } else if (node.matches?.(".subheadline")) {
      const heading = createElement("h2", "md3x-card-heading", node.textContent.trim());
      if (node.id) {
        heading.id = "md3fant-" + node.id;
        heading.tabIndex = -1;
        sections.set("#" + node.id, heading);
      }
      card.append(heading);
    } else {
      const content = renderProfileDataNode(node, { remaining: Number.MAX_SAFE_INTEGER, images: 0 });
      if (content) card.append(content);
    }
  }
  bindDocumentSections(card, sections);
  return card;
}
