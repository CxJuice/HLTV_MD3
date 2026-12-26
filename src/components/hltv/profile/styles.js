import { installPageStyles } from "../../../core/styles.js";
import css0 from "./styles/installProfileStyles.css";
import tabsCss from "./styles/tabs.css";
import contentCss from "./styles/content.css";
import liveMatchCss from "./styles/live-match.css";
import trophiesCss from "./styles/trophies.css";
import careerCss from "./styles/player-career.css";
import surfacesCss from "./styles/surfaces.css";

export function installProfileStyles() {
  installPageStyles("hltv-md3-profile-styles", css0, tabsCss, contentCss, liveMatchCss, trophiesCss, surfacesCss, careerCss);
}
