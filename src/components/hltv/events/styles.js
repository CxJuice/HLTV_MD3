import css0 from "./styles/installEventsArchiveStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
import css2 from "./styles/installEventsStyles-2.css";
function installEventsArchiveStyles() {
  if (document.getElementById("hltv-md3-events-archive-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-events-archive-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
function installEventsStyles() {
  if (document.getElementById("hltv-md3-events-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-events-styles";
  style.textContent = css2;
  installUserscriptStyle(style);
}
export {
  installEventsArchiveStyles,
  installEventsStyles
};
