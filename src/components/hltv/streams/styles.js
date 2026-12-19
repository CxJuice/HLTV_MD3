import css0 from "./styles/installRebuiltStreamsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installRebuiltStreamsStyles() {
  if (document.getElementById("hltv-md3-rebuilt-stream-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-rebuilt-stream-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installRebuiltStreamsStyles
};
