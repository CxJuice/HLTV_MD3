import css0 from "./styles/installBrainStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installBrainStyles() {
  if (document.getElementById("hltv-md3-ai-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-ai-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installBrainStyles
};
