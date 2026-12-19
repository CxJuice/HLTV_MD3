import { configureControl, component, createElement } from "../foundation/element.js";
function createNativeControl({ tag = "input", className = "", label, ...options } = {}) {
  if (!["input", "select", "option", "textarea"].includes(tag)) throw new TypeError(`Unsupported native control: ${tag}`);
  return configureControl(component(createElement(tag, className, label), "native-control", tag), options);
}
export {
  createNativeControl
};
