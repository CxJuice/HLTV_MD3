import css0 from "./styles/installProfileStyles.css";
import tabsCss from "./styles/tabs.css";
import contentCss from "./styles/content.css";
import liveMatchCss from "./styles/live-match.css";
import trophiesCss from "./styles/trophies.css";
import careerCss from "./styles/player-career.css";
import surfacesCss from "./styles/surfaces.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installProfileStyles() {
  if (document.getElementById("hltv-md3-profile-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-profile-styles";
  style.textContent = css0 + "\n" + tabsCss + "\n" + contentCss + "\n" + liveMatchCss + "\n" + trophiesCss + "\n" + surfacesCss + "\n" + careerCss;
  installUserscriptStyle(style);
}
export {
  installProfileStyles
};
