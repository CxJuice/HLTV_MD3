import css0 from "./styles/installTop20Styles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installTop20Styles() {
  if (document.getElementById("hltv-md3-top20-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-top20-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installTop20Styles
};
