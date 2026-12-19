import css0 from "./styles/installProspectsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installProspectsStyles() {
  if (document.getElementById("hltv-md3-prospects-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-prospects-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installProspectsStyles
};
