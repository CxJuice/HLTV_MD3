import defaults from "./defaults.js";
import css0 from "./sitewide-css.js";
import { installUserscriptStyle } from "../../core/styles.js";
import { installDataChartStyles } from "../hltv/charts/styles.js";
function installMd3ComponentStyles() {
  if (document.getElementById("hltv-md3-sitewide-component-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-sitewide-component-styles";
  style.textContent = defaults + "\n" + css0.replaceAll("#hltv-md3-events-root", ":is(#hltv-md3-events-root, #hltv-md3-ranking-root, #hltv-md3-players-root, #hltv-md3-forums-root, #hltv-md3-forum-subpage-root, #hltv-md3-news-archive-root, #hltv-md3-stats-root)");
  installUserscriptStyle(style);
  installDataChartStyles();
}
export {
  installMd3ComponentStyles
};
