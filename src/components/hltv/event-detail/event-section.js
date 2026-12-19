import { createElement } from "../../foundation/element.js";
import { createCardHeader } from "../../containment/card-header.js";
function createEventSection(title, className = "") {
  const section = createElement("section", `md3ed-card ${className}`.trim());
  const header = createCardHeader({ title });
  header.classList.add("md3ed-card-header");
  header.querySelector("h2").classList.add("md3ed-card-title");
  section.append(header);
  return section;
}
export {
  createEventSection
};
