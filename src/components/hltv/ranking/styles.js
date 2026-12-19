import lineupCss from "./styles/lineup.css";
import navigationCss from "./styles/navigation.css";
import css0 from "./styles/installWorldRankingDetailsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
import css1 from "./styles/installValveRankingDetailsStyles-1.css";
import css2 from "./styles/installRankingStyles-2.css";
function installWorldRankingDetailsStyles() {
  if (document.getElementById("hltv-md3-world-ranking-details-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-world-ranking-details-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
function installValveRankingDetailsStyles() {
  if (document.getElementById("hltv-md3-valve-ranking-details-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-valve-ranking-details-styles";
  style.textContent = css1 + lineupCss;
  installUserscriptStyle(style);
}
function installRankingStyles() {
  if (document.getElementById("hltv-md3-ranking-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-ranking-styles";
  style.textContent = css2 + navigationCss + lineupCss;
  installUserscriptStyle(style);
}
export {
  installRankingStyles,
  installValveRankingDetailsStyles,
  installWorldRankingDetailsStyles
};
