import { installBundledMaterialComponents } from "../../vendor/material-web.js";
import { configureControl, component, createElement } from "./element.js";
function materialControl(tag, name, options = {}, variant) {
  installBundledMaterialComponents();
  return configureControl(component(createElement(tag, options.className), name, variant), options);
}
export {
  materialControl
};
