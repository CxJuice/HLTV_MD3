import { createElement } from "../../foundation/element.js";
import { createButton } from "../../actions/button.js";
import { setPlayerCountry } from "../../media/player-country.js";
import { createSearch } from "../../inputs/search.js";
import { renderProfileDataNode } from "../profile/data-node.js";

export function buildSiteSearch(source, root) {
  const heading = createElement("header");
  const form = createSearch({ label: "Search HLTV", className: "md3-result-query" });
  form.firstElementChild.value = source.querySelector("input[name=query]")?.value || "";
  form.append(createButton({ label: "Search", type: "submit", variant: "filled" }));
  heading.append(createElement("h1", "", "Search results"), form);
  root.append(heading);

  const groups = createElement("div", "md3-result-groups");
  const labels = { PLAYER: "Players", TEAM: "Teams", EVENT: "Events" };
  const render = node => renderProfileDataNode(node, { remaining: 2500, images: 100 });
  for (const sourceTable of source.querySelectorAll(":scope > table")) {
    const wrap = render(sourceTable);
    const table = wrap?.querySelector("table");
    if (!table?.rows.length) continue;
    const type = sourceTable.querySelector("[data-result-type]")?.dataset.resultType;
    const first = table.rows[0];
    const group = labels[type];
    if (group && !first.querySelector("a")) {
      first.remove();
      if (type === "PLAYER") {
        for (const link of table.querySelectorAll("td a")) setPlayerCountry(link, link.querySelector("img"));
      }
      const section = createElement("section");
      const title = createElement("h2", "", group);
      title.append(createElement("span", "", table.rows.length));
      section.append(title, wrap);
      groups.append(section);
    } else {
      if (!first.querySelector("a")) {
        for (const cell of Array.from(first.cells)) {
          const label = createElement("th", "", cell.textContent);
          label.scope = "col";
          cell.replaceWith(label);
        }
      }
      root.append(wrap);
    }
    wrap.setAttribute("aria-label", group || "Search results");
    const next = sourceTable.nextElementSibling;
    if (next?.matches(".pagination-component")) {
      const pager = render(next);
      if (pager) {
        pager.classList.add("md3p-search-pages");
        wrap.after(pager);
      }
    }
  }
  if (groups.childElementCount) heading.after(groups);
  if (!heading.nextElementSibling) {
    const empty = createElement("p", "md3-result-empty", "No results found");
    empty.setAttribute("role", "status");
    root.append(empty);
  }
}
