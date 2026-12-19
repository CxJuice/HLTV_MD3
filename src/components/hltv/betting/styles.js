import css0 from "./styles/installBettingAnalyticsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installBettingAnalyticsStyles() {
  if (document.getElementById("hltv-md3-betting-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-betting-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installBettingAnalyticsStyles
};
