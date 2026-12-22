import { materialControl } from "../foundation/material.js";
import { assignTabIdentity, createTab } from "./tab.js";
import { PageMutationObserver } from '../../core/resources.js';
import { cancelMotion, easing, playMotion } from '../foundation/motion.js';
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
  let previous = Math.max(0, items.findIndex(item => item.selected));
  tabs.addEventListener("change", () => {
    const index = tabs.activeTabIndex;
    const item = items[index];
    if (!item) return;
    const direction = Math.sign(index - previous);
    const oldPanel = items[previous]?.panel;
    previous = index;
    onSelect?.(item.value, index);
    if (!direction || !item.panel) return;
    if (oldPanel !== item.panel) cancelMotion(document.getElementById(oldPanel));
    const panel = document.getElementById(item.panel);
    if (!panel || panel.hidden || panel.contains(tabs)) return;
    const offset = direction * (document.dir === 'rtl' ? -12 : 12);
    playMotion(panel, [{ translate: offset + 'px 0' }, { translate: '0 0' }], 200, easing.standard);
  });
  return tabs;
}
export {
  createTabBar,
  createTabs
};
