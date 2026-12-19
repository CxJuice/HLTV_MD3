import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
function buildEventsArchivePagination(source, position) {
  const paginationSource = source?.querySelector(".pagination-component." + position) || source?.querySelector(".pagination-component");
  if (!paginationSource) return null;
  const nav = createElement("nav", "md3ea-pagination");
  nav.setAttribute("aria-label", "Event archive pages");
  const count = sourceText(paginationSource, [".pagination-data"]);
  if (count) nav.append(createElement("span", "md3ea-pagination-count", count));
  const actions = createElement("span", "md3ea-pagination-actions");
  ["pagination-prev", "pagination-next"].forEach((direction) => {
    const original = paginationSource.querySelector("a." + direction);
    if (!original) return;
    const label = direction === "pagination-prev" ? "Previous page" : "Next page";
    const href = original.getAttribute("href");
    if (href) {
      const link = dataAnchor(href, "md3ea-page-button", direction === "pagination-prev" ? "‹" : "›");
      link.setAttribute("aria-label", label);
      actions.append(link);
    } else {
      const button = createElement("span", "md3ea-page-button is-disabled", direction === "pagination-prev" ? "‹" : "›");
      button.setAttribute("aria-label", label);
      button.setAttribute("aria-disabled", "true");
      actions.append(button);
    }
  });
  if (actions.childElementCount) nav.append(actions);
  return nav;
}
export {
  buildEventsArchivePagination
};
