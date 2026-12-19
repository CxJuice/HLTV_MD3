import css0 from "./styles/installForumStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installForumStyles() {
  if (document.getElementById("hltv-md3-forum-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-forum-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installForumStyles
};
