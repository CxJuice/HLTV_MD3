import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { nodeText } from "../../foundation/text.js";
import { createButton } from "../../actions/button.js";
import { sourceText } from "../../../data/source.js";
import { createTextField } from "../../inputs/text-field.js";
import { location } from "../../../core/navigation.js";
import { preservedTypeaheadPlaceholders } from "../../../core/page-state.js";
import { attachExpansion } from "../../containment/expansion.js";
function buildResultStatsControls(columns) {
  const sidebar = columns.querySelector(".leftCol .sidebar-con");
  if (!sidebar) return null;
  const section = createCard({ tag: "section", className: "md3ms-card", label: void 0 });
  section.append(createElement("h2", "md3md-card-title", "Statistics navigation & filters"));
  const groups = createElement("div", "md3ms-control-groups");
  const appendLinks = (label, native) => {
    const links = Array.from(native?.querySelectorAll("a[href]") || []).filter((a) => nodeText(a));
    if (!links.length) return;
    const group = createElement("section", "md3ms-control-group");
    group.append(createElement("h3", "", label));
    const list = createElement("nav", "md3ms-control-links");
    list.setAttribute("aria-label", label);
    links.forEach((a) => {
      const link = createButton({ variant: "text", label: nodeText(a), className: "md3-result-action ", onClick: null, href: a.getAttribute("href") });
      if (a.classList.contains("selected")) link.setAttribute("aria-current", "page");
      if (a.title) link.title = a.title;
      list.append(link);
    });
    group.append(list);
    groups.append(group);
  };
  sidebar.querySelectorAll(".sidebar-box").forEach((box) => {
    const label = sourceText(box, [".sidebar-headline"]);
    if (["Navigation", "Version"].includes(label)) appendLinks(label, box);
  });
  sidebar.querySelectorAll(".filter-column-header").forEach((heading) => appendLinks(nodeText(heading), heading.nextElementSibling));
  const dates = Array.from(sidebar.querySelectorAll("input.filter-date[name]"));
  if (dates.length) {
    const form = createElement("form", "md3ms-date-filter");
    const fields = dates.map((native) => {
      const field = createTextField({ className: "", label: void 0 });
      field.type = "date";
      field.label = native.placeholder;
      field.name = native.name;
      field.value = native.value || new URLSearchParams(location.search).get(native.name) || "";
      form.append(field);
      return field;
    });
    const apply = createButton({ variant: "tonal", className: "", label: "Apply dates" });
    apply.type = "submit";
    form.append(apply);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const url = new URL(location.href);
      fields.forEach((field) => {
        if (field.value) url.searchParams.set(field.name, field.value);
        else url.searchParams.delete(field.name);
      });
      location.assign(url.href);
    });
    groups.append(form);
  }
  const search = sidebar.querySelector(".search-typeahead");
  if (search) {
    const group = createElement("section", "md3ms-control-group md3ms-native-search");
    group.append(createElement("h3", "", "Search stats"));
    const placeholder = document.createComment("HLTV stats context search original position");
    search.before(placeholder);
    preservedTypeaheadPlaceholders.set(search, placeholder);
    search.classList.add("md3p-preserved-typeahead");
    search.querySelector("input")?.setAttribute("aria-label", "Search stats and add to context");
    group.append(search);
    groups.prepend(group);
  }
  section.append(groups);
  return attachExpansion(section, false);
}
export {
  buildResultStatsControls
};
