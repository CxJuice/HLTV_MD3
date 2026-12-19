import newsCss from "./styles/news.css";
import css0 from "./styles/installMajorPageStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installMajorPageStyles() {
  if (document.getElementById("hltv-md3-major-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-major-styles";
  style.textContent = css0 + newsCss;
  installUserscriptStyle(style);
}
export {
  installMajorPageStyles
};
