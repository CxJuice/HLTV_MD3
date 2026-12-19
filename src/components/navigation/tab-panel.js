import { createElement, component } from '../foundation/element.js';
export function createTabPanel({ element, tag = 'div', id, tabId, label, hidden, className = '' } = {}) {
  const panel = component(element || createElement(tag, className), 'tab-panel');
  panel.setAttribute('role', 'tabpanel');
  if (id) panel.id = id;
  if (tabId) panel.setAttribute('aria-labelledby', tabId);
  else if (label) panel.setAttribute('aria-label', label);
  if (hidden != null) panel.hidden = Boolean(hidden);
  return panel;
}
