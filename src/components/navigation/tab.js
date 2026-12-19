import { materialControl } from "../foundation/material.js";
import { nextComponentId } from "../foundation/id.js";
function createTab({ primary = false, panel, active, ...options } = {}) {
  const tab = materialControl(primary ? "md-primary-tab" : "md-secondary-tab", "tab", options, primary ? "primary" : "secondary");
  tab.setAttribute('role', 'tab');
  if (panel) tab.setAttribute("aria-controls", panel);
  if (active != null) {
    tab.active = Boolean(active);
    tab.setAttribute('aria-selected', String(Boolean(active)));
  }
  return tab;
}
function assignTabIdentity(tab, id) {
  tab.id = id || nextComponentId("md3-result-tab");
  return tab;
}
export {
  assignTabIdentity,
  createTab
};
