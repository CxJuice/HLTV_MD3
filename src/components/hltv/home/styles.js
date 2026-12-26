import { installPageStyles } from "../../../core/styles.js";
import homeLayout from "../../../layout/home.css";
import hero from "./styles/hero.css";
import css0 from "./styles/installRebuiltHomeStyles.css";

export function installRebuiltHomeStyles() {
  installPageStyles("hltv-md3-rebuilt-home-styles", css0, homeLayout, hero);
}
