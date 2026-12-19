import { createElement } from "../foundation/element.js";
function dataAnchor(href, className, label) {
  const anchor = createElement("a", className, label);
  anchor.setAttribute("href", href || "#");
  if (!href || href === "#") anchor.setAttribute("aria-disabled", "true");
  return anchor;
}
export {
  dataAnchor
};
