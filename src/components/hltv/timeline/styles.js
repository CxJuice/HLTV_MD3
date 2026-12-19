import css0 from "./styles/installTimelineStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installTimelineStyles() {
  if (document.getElementById("hltv-md3-timeline-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-timeline-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installTimelineStyles
};
