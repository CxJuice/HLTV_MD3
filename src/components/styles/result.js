import { createElement } from "../foundation/element.js";
import css0 from "./result-css.js";
import { installUserscriptStyle } from "../../core/styles.js";
function installResultComponentStyles() {
  if (document.getElementById("hltv-md3-result-component-styles")) return;
  const style = createElement("style");
  style.id = "hltv-md3-result-component-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installResultComponentStyles
};
