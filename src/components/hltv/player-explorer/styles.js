import { installPageStyles } from "../../../core/styles.js";
import paginationCss from "../player-pagination.css";
import css0 from "./styles/installPlayerExplorerStyles.css";

export function installPlayerExplorerStyles() {
  installPageStyles("hltv-md3-player-explorer-styles", css0, paginationCss);
}
