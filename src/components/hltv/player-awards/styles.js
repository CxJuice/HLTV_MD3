import css0 from "./styles/installPlayerAwardsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installPlayerAwardsStyles() {
  if (document.getElementById("hltv-md3-awards-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-awards-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installPlayerAwardsStyles
};
