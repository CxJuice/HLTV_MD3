import { createElement } from "../../foundation/element.js";
import css0 from "./styles/installMatchTimelineStyles.css";
import css1 from "./styles/installMatchDetailStyles-1.css";
import liveScoreboardCss from "./styles/live-scoreboard.css";
import lineupsCss from "./styles/lineups.css";
import simulationCss from './styles/veto-simulation.css';
import { installUserscriptStyle } from "../../../core/styles.js";
function installMatchTimelineStyles() {
  if (document.getElementById("hltv-md3-match-timeline-styles")) return;
  const style = createElement("style");
  style.id = "hltv-md3-match-timeline-styles";
  style.textContent = css0 + '\n' + simulationCss;
  document.head.append(style);
}
function installMatchDetailStyles() {
  if (document.getElementById("hltv-md3-match-detail-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-match-detail-styles";
  style.textContent = css1 + "\n" + liveScoreboardCss + "\n" + lineupsCss;
  installUserscriptStyle(style);
}
export {
  installMatchDetailStyles,
  installMatchTimelineStyles
};
