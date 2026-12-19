import { createFilterPanel, createFilterGroup, createFilterOption, adoptFilterPanel } from '../../selection/filters.js';
import { createElement } from "../../foundation/element.js";
function buildRankingFilters(source) {
  const panelSource = source?.querySelector(".sidebar-con") || document.querySelector(".leftCol .sidebar-con");
  if (!panelSource) return null;
  const panel = createFilterPanel({ className: "md3r-filter-card" });
  panel.setAttribute("aria-label", "Ranking filters");
  panel.append(createElement("h2", "md3r-filter-title", "Ranking filters"));
  Array.from(panelSource?.querySelectorAll(".filter-column-header") || []).forEach((header, index) => {
    const content = header.nextElementSibling;
    if (!content) return;
    const group = createFilterGroup({ title: header.childNodes[0]?.textContent?.replace(/\s+/g, ' ').trim() || 'Options', open: Boolean(content.querySelector('.sidebar-single-line-item.selected')) || index === 0, className: 'md3r-filter-group', optionsClassName: 'md3r-filter-options' });
    const options = group.querySelector('.md3-filter-options');
    Array.from(content.querySelectorAll("a.sidebar-single-line-item")).forEach((item) => {
      const link = createFilterOption({ href: item.getAttribute("href"), className: "md3r-filter-option", label: item.textContent.replace(/\s+/g, " ").trim(), selected: item.classList.contains("selected") });
      if (item.classList.contains("selected")) link.classList.add("is-selected");
      options.append(link);
    });

    panel.append(group);
  });
  return adoptFilterPanel(panel);
}
export {
  buildRankingFilters
};
