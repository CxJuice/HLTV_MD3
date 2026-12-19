import { createElement } from "../../foundation/element.js";
import { createButton } from "../../actions/button.js";
import { nodeText } from "../../foundation/text.js";
function buildResultViewLinks(source) {
  const nav = createElement("nav", "md3ms-view-links");
  nav.setAttribute("aria-label", "Match statistics views");
  source.querySelectorAll(".stats-top-menu-item-link").forEach((native) => {
    const link = createButton({ variant: "text", label: nodeText(native).replace(/Beta$/, " · Beta"), className: "md3-result-action md3ms-view-link", onClick: null, href: native.getAttribute("href") });
    if (native.classList.contains("selected")) {
      link.setAttribute("aria-current", "page");
      link.dataset.current = "true";
    }
    nav.append(link);
  });
  return nav;
}
export {
  buildResultViewLinks
};
