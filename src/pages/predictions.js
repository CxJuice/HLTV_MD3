import { createElement } from "../components/foundation/element.js";
import { installUserscriptStyle } from "../core/styles.js";
import css from "../components/hltv/top20/styles/predictions.css";

export function rebuildPredictions() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(".contentCol .prediction-wrapper");
  if (!source || document.getElementById("hltv-md3-predictions-root")) return;
  const style = createElement("style", "", css);
  style.id = "hltv-md3-predictions-styles";
  installUserscriptStyle(style);
  const root = createElement("main");
  root.id = "hltv-md3-predictions-root";
  // Keep the original mount, even before HLTV initializes its editor and leaderboard.
  root.append(source);
  columns.classList.add("md3pred-mounted");
  columns.append(root);
}
