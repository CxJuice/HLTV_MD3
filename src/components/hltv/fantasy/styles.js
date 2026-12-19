import css0 from "./styles/installFantasyStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installFantasyStyles() {
  if (document.getElementById("hltv-md3-fantasy-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-fantasy-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installFantasyStyles
};
