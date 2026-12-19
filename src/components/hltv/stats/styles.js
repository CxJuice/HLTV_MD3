import css0 from "./styles/installStatsDataPageStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
import css1 from "./styles/installStatsOverviewStyles-1.css";
function installStatsDataPageStyles() {
  if (document.getElementById("hltv-md3-stats-listing-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-stats-listing-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
function installStatsOverviewStyles() {
  if (document.getElementById("hltv-md3-stats-overview-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-stats-overview-styles";
  style.textContent = css1;
  installUserscriptStyle(style);
}
export {
  installStatsDataPageStyles,
  installStatsOverviewStyles
};
