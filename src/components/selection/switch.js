import { materialControl } from "../foundation/material.js";
import { createElement } from "../foundation/element.js";
function createSwitch({ selected = false, onChange, ...options } = {}) {
  const control = materialControl("md-switch", "switch", options);
  control.selected = Boolean(selected);
  if (onChange) control.addEventListener("change", () => onChange(control.selected));
  return control;
}
// Material binds the checked attribute. After a user click, updating that
// attribute alone no longer resets the underlying checkbox's live state.
export function setSwitchSelected(control, selected) {
  control.selected = selected;
  const input = control.shadowRoot?.querySelector('input[type="checkbox"]');
  if (input) input.checked = selected;
}
function createLabeledSwitch({ label, ariaLabel, className, onChange, selected, disabled } = {}) {
  const wrapper = createElement("label", className, label);
  wrapper.append(createSwitch({ ariaLabel: ariaLabel || label, onChange, selected, disabled }));
  return wrapper;
}
export {
  createLabeledSwitch,
  createSwitch
};
