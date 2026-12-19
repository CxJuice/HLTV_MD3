import { createFilterPanel, createFilterGroup, createFilterOption, createFilterField, adoptFilterPanel } from '../../selection/filters.js';
import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
function buildResultsFilters(source) {
  const panel = createFilterPanel({ className: "md3r-filter-card" });
  panel.setAttribute("aria-label", "Filter match results");
  panel.append(createElement("h2", "md3r-filter-title", "Filters"));
  const original = source?.querySelector(".sidebar-box");
  const headers = Array.from(original?.querySelectorAll(".filter-column-header") || []);
  headers.forEach((header, index) => {
    const content = header.nextElementSibling;
    if (!content) return;
    const title = header.childNodes[0]?.textContent?.replace(/\s+/g, " ").trim() || "Options";
    const group = createFilterGroup({ title, open: Boolean(content.querySelector('.sidebar-single-line-item.selected')) || index < 2, className: 'md3r-filter-group', optionsClassName: 'md3r-filter-options' });
    const options = group.querySelector('.md3-filter-options');
    Array.from(content.querySelectorAll("a.sidebar-single-line-item")).forEach((item) => {
      let label = item.textContent?.replace(/\s+/g, " ").trim() || "";
      if (title.toLowerCase() === "stars") {
        const count = Number(new URL(item.href, location.href).searchParams.get("stars")) || 0;
        label = count ? "★".repeat(Math.min(count, 5)) : "All";
      }
      const option = createFilterOption({ href: item.getAttribute("href"), className: "md3r-filter-option", label });
      const selected = item.classList.contains("selected");
      if (selected) {
        option.setAttribute("aria-current", "true");
        option.classList.add("is-selected");
      }
      if (item.title) option.title = item.title;
      options.append(option);
    });
    Array.from(content.querySelectorAll("input")).forEach((input) => {
      const control = input.cloneNode(true);
      control.value = input.value;
      control.checked = input.checked;
      control.removeAttribute("id");
      control.id = "md3r-control-" + (input.name || input.className).replace(/[^a-z0-9_-]/gi, "-") + "-" + options.childElementCount;
      control.classList.add("md3r-filter-input");
      const name = input.getAttribute("placeholder") || input.name || title;
      const field = createFilterField({ label: name, control, className: 'md3r-filter-field' });
      field.htmlFor = control.id;
      const mirrorValue = (type) => {
        input.value = control.value;
        input.dispatchEvent(new Event(type, { bubbles: true }));
        if (type === "input") input.dispatchEvent(new Event("keyup", { bubbles: true }));
      };
      control.addEventListener("input", () => mirrorValue("input"));
      control.addEventListener("change", () => mirrorValue("change"));
      options.append(field);
    });

    panel.append(group);
  });
  return headers.length ? adoptFilterPanel(panel) : null;
}
export {
  buildResultsFilters
};
