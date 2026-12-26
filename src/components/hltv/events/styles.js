import { installPageStyles } from "../../../core/styles.js";
import statusNav from "./styles/status-nav.css";
import css0 from "./styles/installEventsArchiveStyles.css";
import css2 from "./styles/installEventsStyles-2.css";

export function installEventsArchiveStyles() {
  installPageStyles("hltv-md3-events-archive-styles", statusNav, css0);
}

export function installEventsStyles() {
  installPageStyles("hltv-md3-events-styles", statusNav, css2);
}
