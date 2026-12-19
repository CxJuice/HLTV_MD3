import { materialControl } from "../foundation/material.js";
import { createIcon } from "../foundation/svg.js";
function createIconButton({ icon, selected, toggle, ...options } = {}) {
  const button = materialControl("md-icon-button", "icon-button", options, "standard");
  button.type = "button";
  if (toggle != null) button.toggle = Boolean(toggle);
  if (selected != null) button.selected = Boolean(selected);
  if (icon) button.append(createIcon(icon));
  return button;
}
export {
  createIconButton
};
