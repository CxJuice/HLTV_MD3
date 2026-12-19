import css0 from "./styles/installResultsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installResultsStyles() {
  if (document.getElementById("hltv-md3-results-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-results-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installResultsStyles
};
