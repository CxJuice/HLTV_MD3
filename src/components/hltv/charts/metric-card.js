import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
function createMetricCard({ title, description, className = "" } = {}) {
  const section = createCard({ tag: "section", className: "md3ms-card md3c-card " + className, label: void 0 });
  const header = createElement("header", "md3c-card-heading");
  header.append(createElement("h2", "md3ms-title", title));
  if (description) header.append(createElement("p", "md3c-caption", description));
  section.append(header);
  return section;
}
export {
  createMetricCard
};
