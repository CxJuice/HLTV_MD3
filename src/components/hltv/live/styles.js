import css0 from "./styles/installLiveStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installLiveStyles() {
  if (document.getElementById("hltv-md3-live-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-live-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installLiveStyles
};
