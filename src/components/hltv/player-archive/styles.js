import paginationCss from "../player-pagination.css";
import css0 from "./styles/installPlayerArchiveStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installPlayerArchiveStyles() {
  if (document.getElementById("hltv-md3-player-archive-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-player-archive-styles";
  style.textContent = css0 + "\n" + paginationCss;
  installUserscriptStyle(style);
}
export {
  installPlayerArchiveStyles
};
