import css0 from "./styles/installForumSubpageStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installForumSubpageStyles() {
  if (document.getElementById("hltv-md3-forum-subpage-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-forum-subpage-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installForumSubpageStyles
};
