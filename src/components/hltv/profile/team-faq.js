import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { renderProfileDataNode } from "./data-node.js";

function buildTeamFaq(source, title = "FAQ") {
  const card = createCard({ className: "md3p-data-card md3p-data-card-wide md3p-team-faq-card" });
  card.append(createElement("h3", "md3p-data-heading", title));
  const list = createElement("div", "md3p-team-faq-list");
  const items = source.matches("details") ? [source] : source.querySelectorAll("details.faq-container");
  for (const item of items) {
    const detail = renderProfileDataNode(item, { remaining: 800, images: 16 });
    if (detail) list.append(detail);
  }
  card.append(list);
  return card;
}
export { buildTeamFaq };
