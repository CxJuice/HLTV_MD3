import paginationCss from "../player-pagination.css";
import css0 from "./styles/installPlayerExplorerStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installPlayerExplorerStyles() {
  if (document.getElementById("hltv-md3-player-explorer-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-player-explorer-styles";
  style.textContent = css0 + "\n" + paginationCss;
  installUserscriptStyle(style);
}
export {
  installPlayerExplorerStyles
};
