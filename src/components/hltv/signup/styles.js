import css0 from "./styles/installSignupStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installSignupStyles() {
  if (document.getElementById("hltv-md3-signup-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-signup-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installSignupStyles
};
