import { createElement } from "../../foundation/element.js";
import { installUserscriptStyle } from "../../../core/styles.js";
import css0 from "./styles/installResultDataDesignStyles.css";
function installResultDataDesignStyles() {
  if (document.getElementById("hltv-md3-data-design-styles")) return;
  const style = createElement("style");
  style.id = "hltv-md3-data-design-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installResultDataDesignStyles
};
