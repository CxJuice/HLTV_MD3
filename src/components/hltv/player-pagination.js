import { createElement } from "../foundation/element.js";
import { createIcon } from "../foundation/svg.js";
import { dataAnchor } from "../navigation/link.js";

export function playerPagination(label, current, previous, next) {
  const pager = createElement("nav", "md3-player-pagination");
  pager.setAttribute("aria-label", label);
  const count = createElement("span", "md3p-page-number", current);
  count.setAttribute("aria-current", "page");
  pager.append(count);
  for (const [name, source, path] of [
    ["Previous page", previous, "M15.4 7.4 10.8 12l4.6 4.6L14 18l-6-6 6-6Z"],
    ["Next page", next, "m10 6 6 6-6 6-1.4-1.4 4.6-4.6-4.6-4.6Z"]
  ]) {
    const href = source?.getAttribute("href");
    const arrow = href ? dataAnchor(href, "md3p-page-link") : createElement("span", "md3p-page-link");
    if (!href) arrow.setAttribute("aria-disabled", "true");
    arrow.title = name;
    arrow.setAttribute("aria-label", name);
    arrow.append(createIcon(path));
    pager.append(arrow);
  }
  return pager;
}
