import pageFrameStyles from "./page-frame.css";
import shellStyles from "./structural-shell.css";
import homeStyles from "./structural-home.css";
import contentStyles from "./structural-content.css";
import responsiveStyles from "./structural-responsive.css";
import css0 from "../styles/layout/structural/installStructuralStyles.css";
import css1 from "../styles/layout/structural/installStructuralStyles-1.css";
import loginLayout from "./login.css";
import accountLayout from "./account.css";
import appBarLayout from "./app-bar.css";
import motionLayout from "./motion.css";
import sortIndicators from "../components/collections/sort-indicators.css";
import { installUserscriptStyle } from "../core/styles.js";
import { installPageTypographyStyles } from "./typography.js";

function installStructuralStyles() {
  if (document.getElementById("hltv-md3-structure-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-structure-styles";
  style.textContent = [
    shellStyles,
    pageFrameStyles,
    homeStyles,
    contentStyles,
    responsiveStyles,
    css0,
    css1,
    appBarLayout,
    accountLayout,
    loginLayout,
    motionLayout,
    sortIndicators
  ].join("\n");
  installUserscriptStyle(style);
  installPageTypographyStyles();
}
export {
  installStructuralStyles
};
