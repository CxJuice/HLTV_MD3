import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { installSignupStyles } from "../components/hltv/signup/styles.js";
function rebuildSignupPage() {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .signup");
  if (!grid || !source || document.getElementById("hltv-md3-signup-root")) return;
  const root = createElement("main", "md3su-root");
  root.id = "hltv-md3-signup-root";
  root.setAttribute("aria-label", sourceText(source, [".header", "h1", "h2"]) || "HLTV account registration");
  source.classList.add("md3su-form-card");
  root.append(source);
  grid.classList.add("md3su-mounted");
  grid.append(root);
  installSignupStyles();
}
export {
  rebuildSignupPage
};
