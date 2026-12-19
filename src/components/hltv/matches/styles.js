import css0 from "./styles/installMatchesStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installMatchesStyles() {
  if (document.getElementById("hltv-md3-matches-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-matches-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installMatchesStyles
};
