import { PageMutationObserver } from "../core/resources.js";
import { createStatus } from "../components/communication/status.js";
import { createPillAction } from "../components/actions/button.js";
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
  const editor = source.querySelector("[data-top20-predictions-json]");
  if (!editor) return;
  // Leave the application's mount intact so a later successful render recovers.
  let failure;
  const sync = () => {
    const failed = editor.querySelector(":scope > h2")?.textContent.trim() === "Unexpected Application Error!";
    if (failed && !failure) {
      editor.classList.add("md3pred-failed");
      failure = createStatus({ tag: "div", className: "md3pred-error", label: "Predictions could not be loaded.", kind: "error" });
      const retry = createPillAction({ label: "Retry", primary: true });
      retry.addEventListener("click", () => window.location.reload());
      failure.append(retry);
      editor.after(failure);
    } else if (!failed && failure) {
      failure.remove();
      failure = null;
      editor.classList.remove("md3pred-failed");
    }
  };
  sync();
  new PageMutationObserver(sync).observe(editor, { childList: true, subtree: true });
}
