import { createFilterPanel, createFilterGroup, createFilterOption, createFilterField, adoptFilterPanel } from '../../selection/filters.js';
import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
import { pageTimeout, pageClearTimeout } from "../../../core/resources.js";

// Parsed results have no date picker or typeahead listeners to mirror into.
function bindResultField(control, field) {
  const base = new URL(location.href);
  base.searchParams.delete("offset");
  if (control.matches(".filter-date") && ["startDate", "endDate"].includes(control.name)) {
    control.type = "date";
    control.value = base.searchParams.get(control.name) || "";
    control.addEventListener("change", () => {
      if (control.value) base.searchParams.set(control.name, control.value);
      else base.searchParams.delete(control.name);
      location.assign(base.href);
    });
    return;
  }
  const endpoint = control.dataset.searchUrl;
  const key = endpoint?.match(/^\/search(Team|Player|Event)\?term=$/)?.[1].toLowerCase();
  if (!key) return;
  const suggestions = createElement("div", "md3-filter-options");
  suggestions.setAttribute("aria-live", "polite");
  field.after(suggestions);
  let timer, request;
  control.addEventListener("input", () => {
    request?.abort();
    if (timer) pageClearTimeout(timer);
    suggestions.replaceChildren();
    const term = control.value.trim();
    if (term.length < 2) return;
    timer = pageTimeout(async () => {
      if (!control.isConnected) return;
      request = new AbortController();
      try {
        const response = await fetch(endpoint + encodeURIComponent(term), { signal: request.signal });
        if (!response.ok) return;
        const rows = await response.json();
        if (!control.isConnected || term !== control.value.trim() || !Array.isArray(rows)) return;
        for (const row of rows.slice(0, 8)) {
          const label = row.nickName || row.name;
          if (!label || !Number.isSafeInteger(row.id)) continue;
          const target = new URL(base);
          if (!target.searchParams.getAll(key).includes(String(row.id))) target.searchParams.append(key, row.id);
          suggestions.append(createFilterOption({ href: target.href, label, className: "md3r-filter-option" }));
        }
      } catch { /* Cancelled input or temporarily unavailable suggestions. */ }
    }, 200);
  });
}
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
      options.append(field);
      if (source.ownerDocument !== document) {
        bindResultField(control, field);
        return;
      }
      const mirrorValue = (type) => {
        input.value = control.value;
        input.dispatchEvent(new Event(type, { bubbles: true }));
        if (type === "input") input.dispatchEvent(new Event("keyup", { bubbles: true }));
      };
      control.addEventListener("input", () => mirrorValue("input"));
      control.addEventListener("change", () => mirrorValue("change"));
    });

    panel.append(group);
  });
  return headers.length ? adoptFilterPanel(panel) : null;
}
export {
  buildResultsFilters
};
