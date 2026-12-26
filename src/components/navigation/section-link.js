import { location, pageHistory } from "../../core/navigation.js";
import { pageFrame } from "../../core/resources.js";
import { canAnimate } from "../foundation/motion.js";
import { dataAnchor } from "./link.js";

// Source hashes can differ from the reconstructed section IDs.
export function createSectionLink(hash, className, label, target, { smooth = false } = {}) {
  const link = dataAnchor(hash, className, label);
  if (location.hash === hash || (target.id && location.hash === "#" + target.id)) {
    pageFrame(() => target.scrollIntoView({ block: "start" }));
  }
  link.addEventListener("click", (event) => {
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    pageHistory.replaceState(history.state, "", hash);
    const behavior = smooth && canAnimate(target) ? "smooth" : "auto";
    target.scrollIntoView({ behavior, block: "start" });
  });
  return link;
}
