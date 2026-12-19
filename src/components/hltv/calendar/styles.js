import css0 from "./styles/installCalendarStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installCalendarStyles() {
  if (document.getElementById("hltv-md3-calendar-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-calendar-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installCalendarStyles
};
