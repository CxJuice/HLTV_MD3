import { materialControl } from "../foundation/material.js";
import { assignTabIdentity, createTab } from "./tab.js";
import { PageMutationObserver } from '../../core/resources.js';
function createTabBar({ label, className = "", autoActivate } = {}) {
  const tabs = materialControl("md-tabs", "tabs", { className, ariaLabel: label });
  tabs.setAttribute('role', 'tablist');
  const syncSelection = () => {
    for (const tab of tabs.children) {
      if (tab.dataset.md3Component !== 'tab') continue;
      const active = Boolean(tab.active);
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active && !tab.disabled ? 0 : -1;
    }
  };
  const observer = new PageMutationObserver(syncSelection);
  observer.observe(tabs, { childList: true, subtree: true, attributes: true, attributeFilter: ['active', 'disabled'] });
  tabs.addEventListener('change', syncSelection);
  if (autoActivate != null) tabs.autoActivate = Boolean(autoActivate);
  return tabs;
}
function createTabs({ label, items, onSelect, primary = false, className = "md3-result-tabs" } = {}) {
  const tabs = createTabBar({ label, className, autoActivate: !primary });
  const hasSelected = items.some((item) => item.selected);
  items.forEach((item, index) => tabs.append(assignTabIdentity(createTab({ label: item.label, primary, panel: item.panel, disabled: item.disabled, active: item.selected || !hasSelected && index === 0 }), item.id)));
  tabs.addEventListener("change", () => {
    const item = items[tabs.activeTabIndex];
    if (item) onSelect?.(item.value, tabs.activeTabIndex);
  });
  return tabs;
}
export {
  createTabBar,
  createTabs
};
