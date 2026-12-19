import { adoptFilterPanel } from '../selection/filters.js';

const FILTER_PANEL_SELECTOR = '.md3-filter-panel,.md3r-filter-card,.md3e-filter-card,.md3m-filter-card,.md3s-filter-card,.md3sl-filters,.md3t-filters,.md3pe-filter-card,.md3pe-quick-card,.md3s-filter-section,.md3pros-side-card:has(.md3pros-country-select,.md3pros-edition-group),.md3lb-filters,.md3aw-controls';
function decorateFilterComponents(root) {
  if (!root) return;
  if (root.matches?.(FILTER_PANEL_SELECTOR)) adoptFilterPanel(root);
  root.querySelectorAll(FILTER_PANEL_SELECTOR).forEach(adoptFilterPanel);
}
export { decorateFilterComponents };
