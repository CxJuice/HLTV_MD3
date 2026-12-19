import css0 from "./styles/installHallOfFameProfileStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installHallOfFameProfileStyles() {
  if (document.getElementById("hltv-md3-hof-profile-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-hof-profile-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installHallOfFameProfileStyles
};
