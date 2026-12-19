import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
function buildResultsPagination(source) {
  if (!source) return null;
  const nav = createElement("nav", "md3r-pagination");
  nav.setAttribute("aria-label", "Results pages");
  const summary = source.querySelector(".pagination-data")?.textContent?.replace(/\s+/g, " ").trim();
  if (summary) nav.append(createElement("span", "md3r-pagination-summary", summary));
  Array.from(source.querySelectorAll("a[href]")).forEach((item) => {
    const previous = item.classList.contains("pagination-prev");
    const label = previous ? "Previous" : "Next";
    const link = dataAnchor(item.getAttribute("href"), "md3r-page-link", label);
    link.setAttribute("aria-label", label + " results page");
    if (item.classList.contains("inactive")) {
      link.removeAttribute("href");
      link.setAttribute("aria-disabled", "true");
    }
    nav.append(link);
  });
  return nav;
}
export {
  buildResultsPagination
};
