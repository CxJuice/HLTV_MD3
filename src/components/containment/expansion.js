import { animateExpansion } from "./animate-expansion.js";
import { createElement } from "../foundation/element.js";
import { nextComponentId } from "../foundation/id.js";
import { nodeText } from "../foundation/text.js";
import { createIconButton } from "../actions/icon-button.js";
function attachExpansion(section, open = true) {
  if (!section || section.classList.contains("md3-result-disclosure")) return section;
  const title = section.querySelector(":scope > h2, :scope > h3, :scope > header h2, :scope > header h3");
  if (!title) return section;
  let header = title.parentElement.matches("header") ? title.parentElement : null;
  if (!header) {
    header = createElement("header", "md3md-card-header");
    title.before(header);
    header.append(title);
  }
  header.classList.add("md3-result-section-header");
  const body = createElement("div", "md3-result-section-body");
  body.id = (section.id || nextComponentId("md3-result-section")) + "-body";
  for (const node of [...section.children]) if (node !== header) body.append(node);
  const label = nodeText(title);
  const toggle = createIconButton({ className: "md3-result-disclosure-toggle", icon: "m7 10 5 5 5-5-1.4-1.4-3.6 3.6-3.6-3.6Z" });
  toggle.setAttribute("aria-controls", body.id);
  const setOpen = (value, animate = false) => {
    section.dataset.expanded = String(value);
    animateExpansion(body, value, !animate);
    toggle.setAttribute("aria-expanded", String(value));
    toggle.setAttribute("aria-label", (value ? "Collapse " : "Expand ") + label);
    section.dispatchEvent(new CustomEvent("md3-section-toggle", { detail: { open: value } }));
  };
  // Restoring persisted state and jumping to a section require final geometry immediately.
  toggle.addEventListener("click", event => setOpen(section.dataset.expanded !== "true", event.isTrusted));
  section.addEventListener("md3-section-open", () => setOpen(true));
  (header.querySelector(":scope > .md3-card-header-actions") || header).append(toggle);
  section.append(body);
  section.classList.add("md3-result-disclosure");
  setOpen(open);
  return section;
}
export {
  attachExpansion
};
