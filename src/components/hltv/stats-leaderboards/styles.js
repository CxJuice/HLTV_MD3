import css0 from "./styles/installStatsLeaderboardsStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installStatsLeaderboardsStyles() {
  if (document.getElementById("hltv-md3-leaderboards-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-leaderboards-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installStatsLeaderboardsStyles
};
