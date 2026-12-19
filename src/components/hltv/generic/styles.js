import css0 from "./styles/installGenericPageStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installGenericPageStyles() {
  if (document.getElementById("hltv-md3-generic-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-generic-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installGenericPageStyles
};
