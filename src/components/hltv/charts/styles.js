import css0 from "./styles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installDataChartStyles() {
  if (document.getElementById("hltv-md3-data-chart-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-data-chart-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installDataChartStyles
};
