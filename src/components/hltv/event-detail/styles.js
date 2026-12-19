import css0 from "./styles/installEventDetailStyles.css";
import bracketCss from './styles/event-bracket.css';
import { installUserscriptStyle } from "../../../core/styles.js";
function installEventDetailStyles() {
  if (document.getElementById("hltv-md3-event-detail-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-event-detail-styles";
  style.textContent = css0 + '\n' + bracketCss;
  installUserscriptStyle(style);
}
export {
  installEventDetailStyles
};
