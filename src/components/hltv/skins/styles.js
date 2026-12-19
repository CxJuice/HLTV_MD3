import css0 from "./styles/installSkinsPageStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installSkinsPageStyles() {
  if (document.getElementById("hltv-md3-skins-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-skins-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installSkinsPageStyles
};
