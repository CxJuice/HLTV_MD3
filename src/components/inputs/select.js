import { materialControl } from "../foundation/material.js";
import { createElement } from "../foundation/element.js";
function createSelectOption({ label, supporting, selected, ...options } = {}) {
  const option = materialControl("md-select-option", "select-option", options);
  if (selected != null) option.selected = Boolean(selected);
  if (label != null) {
    const text = createElement("div", "", label);
    text.slot = "headline";
    option.append(text);
  }
  if (supporting) {
    const text = createElement("div", "", supporting);
    text.slot = "supporting-text";
    option.append(text);
  }
  return option;
}
function createSelect({ label, items, value, onChange, ...options } = {}) {
  const select = materialControl("md-outlined-select", "select", options, "outlined");
  if (label != null) select.label = label;
  select.menuPositioning = "fixed";
  for (const item of items || []) select.append(createSelectOption({ ...item, value: String(item.value), selected: String(item.value) === String(value) }));
  if (value != null) select.value = String(value);
  if (onChange) select.addEventListener("change", () => onChange(select.value));
  return select;
}
export {
  createSelect,
  createSelectOption
};
