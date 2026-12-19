import navigationCss from "../ranking/styles/navigation.css";
import css0 from "./styles/installVrsInvitesStyles.css";
import { installUserscriptStyle } from "../../../core/styles.js";
function installVrsInvitesStyles() {
  if (document.getElementById("hltv-md3-vrs-invites-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-vrs-invites-styles";
  style.textContent = css0 + navigationCss;
  installUserscriptStyle(style);
}
export {
  installVrsInvitesStyles
};
