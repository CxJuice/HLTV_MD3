import { installPageStyles } from "../../../core/styles.js";
import lineupCss from "./styles/lineup.css";
import navigationCss from "./styles/navigation.css";
import css0 from "./styles/installWorldRankingDetailsStyles.css";
import css1 from "./styles/installValveRankingDetailsStyles-1.css";
import css2 from "./styles/installRankingStyles-2.css";

export function installWorldRankingDetailsStyles() {
  installPageStyles("hltv-md3-world-ranking-details-styles", css0);
}

export function installValveRankingDetailsStyles() {
  installPageStyles("hltv-md3-valve-ranking-details-styles", css1, lineupCss);
}

export function installRankingStyles() {
  installPageStyles("hltv-md3-ranking-styles", css2, navigationCss, lineupCss);
}
