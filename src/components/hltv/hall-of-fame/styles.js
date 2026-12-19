import css0 from "./styles/installHallOfFameStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installHallOfFameStyles() {
  if (document.getElementById("hltv-md3-hall-of-fame-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-hall-of-fame-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installHallOfFameStyles
};
