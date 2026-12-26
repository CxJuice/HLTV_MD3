import { installPageStyles } from "../../../core/styles.js";
import css0 from "./styles/installStatsDataPageStyles.css";
import css1 from "./styles/installStatsOverviewStyles-1.css";

export function installStatsDataPageStyles() {
  installPageStyles("hltv-md3-stats-listing-styles", css0);
}

export function installStatsOverviewStyles() {
  installPageStyles("hltv-md3-stats-overview-styles", css1);
}
