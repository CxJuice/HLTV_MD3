import css0 from "./styles/installConfirmedStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installConfirmedStyles() {
  if (document.getElementById("hltv-md3-confirmed-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-confirmed-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installConfirmedStyles
};
