import { createElement } from "../../foundation/element.js";
import css0 from "./styles/installMatchTimelineStyles.css";
import css1 from "./styles/installMatchDetailStyles-1.css";
import liveScoreboardCss from "./styles/live-scoreboard.css";
import panelUiCss from "./styles/panel-ui.css";
import livePanelLayoutCss from "./styles/live-panel-layout.css";
import lineupsCss from "./styles/lineups.css";
import comparisonPickerCss from "./styles/comparison-picker.css";
import mapComparisonCss from "./styles/map-comparison.css";
import matchLayoutCss from "./styles/match-layout.css";
import matchSectionsCss from "./styles/match-sections.css";
import simulationCss from './styles/veto-simulation.css';
import { installUserscriptStyle } from "../../../core/styles.js";
function installMatchTimelineStyles() {
  if (document.getElementById("hltv-md3-match-timeline-styles")) return;
  const style = createElement("style");
  style.id = "hltv-md3-match-timeline-styles";
  style.textContent = css0 + '\n' + simulationCss;
  installUserscriptStyle(style);
}
function installMatchDetailStyles() {
  if (document.getElementById("hltv-md3-match-detail-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-match-detail-styles";
  style.textContent = [css1, liveScoreboardCss, livePanelLayoutCss, lineupsCss, comparisonPickerCss, mapComparisonCss, matchLayoutCss, matchSectionsCss, panelUiCss].join("\n");
  installUserscriptStyle(style);
}
export {
  installMatchDetailStyles,
  installMatchTimelineStyles
};
