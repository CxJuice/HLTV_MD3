import { createElement } from "../../foundation/element.js";
import { createActionLink } from "../../actions/button.js";
import { safeProfileHref } from "../profile/model.js";
function buildTransfersPagination(source) {
  const sourcePager = source.querySelector(".transfer-pagination");
  if (!sourcePager) return null;
  const previous = sourcePager.querySelector(".pagination-prev[href]");
  const next = sourcePager.querySelector(".pagination-next[href]");
  if (!previous && !next) return null;
  const nav = createElement("nav", "md3t-pagination");
  nav.setAttribute("aria-label", "Transfer pages");
  if (previous) nav.append(createActionLink(safeProfileHref(previous.getAttribute("href")), "md3t-page-link", "Previous page", { primary: false, compact: false }));
  if (next) nav.append(createActionLink(safeProfileHref(next.getAttribute("href")), "md3t-page-link", "Next page", { primary: false, compact: false }));
  return nav;
}
export {
  buildTransfersPagination
};
