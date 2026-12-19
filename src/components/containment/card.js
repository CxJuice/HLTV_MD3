import { component, createElement } from "../foundation/element.js";
function createCard({ tag = "section", className = "", variant = "outlined", label } = {}) {
  if (!["filled", "outlined", "elevated"].includes(variant)) throw new TypeError(`Unsupported card variant: ${variant}`);
  return component(createElement(tag, className, label), "card", variant);
}
export {
  createCard
};
