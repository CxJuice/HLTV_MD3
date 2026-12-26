import { installPageStyles } from "../../../core/styles.js";
import newsCss from "./styles/news.css";
import css0 from "./styles/installMajorPageStyles.css";

export function installMajorPageStyles() {
  installPageStyles("hltv-md3-major-styles", css0, newsCss);
}
