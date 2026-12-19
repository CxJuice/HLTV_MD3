import { materialControl } from "../foundation/material.js";
function createCheckbox({ checked = false, indeterminate = false, ...options } = {}) {
  const checkbox = materialControl("md-checkbox", "checkbox", options);
  checkbox.checked = Boolean(checked);
  checkbox.indeterminate = Boolean(indeterminate);
  return checkbox;
}
export {
  createCheckbox
};
