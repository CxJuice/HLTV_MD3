import homeLayout from "../../../layout/home.css";
import css0 from "./styles/installRebuiltHomeStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installRebuiltHomeStyles() {
  if (document.getElementById("hltv-md3-rebuilt-home-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-rebuilt-home-styles";
  style.textContent = css0 + "\n" + homeLayout;
  installUserscriptStyle(style);
}
export {
  installRebuiltHomeStyles
};
