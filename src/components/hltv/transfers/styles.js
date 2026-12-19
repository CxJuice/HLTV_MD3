import css0 from "./styles/installTransfersStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installTransfersStyles() {
  if (document.getElementById("hltv-md3-transfers-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-transfers-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installTransfersStyles
};
