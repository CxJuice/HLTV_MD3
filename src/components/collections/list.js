import { component, createElement } from "../foundation/element.js";
import { materialControl } from "../foundation/material.js";

export function createMaterialList({ className = "", label } = {}) {
  const list = materialControl("md-list", "list", { className, ariaLabel: label });
  list.setAttribute("role", "list");
  return list;
}

function createList({ tag = "ul", className = "", label } = {}) {
  const list = component(createElement(tag, className), "list");
  if (label) list.setAttribute("aria-label", label);
  return list;
}
export {
  createList
};
