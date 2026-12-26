import { installPageStyles } from "../../../core/styles.js";
import css0 from "./styles/installEventDetailStyles.css";
import bracketCss from './styles/event-bracket.css';
import simulatorCss from './styles/simulator.css';

export function installEventDetailStyles() {
  installPageStyles("hltv-md3-event-detail-styles", css0, bracketCss, simulatorCss);
}
