import { installPageStyles } from "../../../core/styles.js";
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

export function installMatchTimelineStyles() {
  installPageStyles("hltv-md3-match-timeline-styles", css0, simulationCss);
}

export function installMatchDetailStyles() {
  installPageStyles(
    "hltv-md3-match-detail-styles",
    css1,
    liveScoreboardCss,
    livePanelLayoutCss,
    lineupsCss,
    comparisonPickerCss,
    mapComparisonCss,
    matchLayoutCss,
    matchSectionsCss,
    panelUiCss
  );
}
