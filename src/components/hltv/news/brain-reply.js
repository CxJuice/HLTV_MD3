import { createNativeButton } from "../../actions/native-button.js";
import { nextComponentId } from "../../foundation/id.js";

// Keep editorial link and image handling, but own the disclosure. Native
// delegated Brain handlers aren't available on every article navigation.
export function bindBrainWidget(source, widget) {
  const extra = Array.from(widget.querySelectorAll(".brainanswer-overflow"))
    .filter(group => group.closest(".brainanswer-widget") === widget);
  if (!extra.length) return;
  const original = source.querySelector(":scope > .brainanswer-fold");
  const more = original?.querySelector(".brainanswer-fold-more")?.textContent.trim() || "Show more";
  const less = original?.querySelector(".brainanswer-fold-less")?.textContent.trim() || "Show fewer";
  const toggle = createNativeButton({ className: "md3a-brain-toggle" });
  for (const group of extra) group.id = nextComponentId("md3a-brain-extra");
  toggle.setAttribute("aria-controls", extra.map(group => group.id).join(" "));
  function setExpanded(expanded) {
    widget.classList.toggle("brainanswer-widget--unfolded", expanded);
    for (const group of extra) group.hidden = !expanded;
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.textContent = expanded ? less : more;
  }
  toggle.addEventListener("click", () => setExpanded(toggle.getAttribute("aria-expanded") !== "true"));
  setExpanded(source.classList.contains("brainanswer-widget--unfolded"));
  widget.insertBefore(toggle, widget.querySelector(":scope > .brainanswer-filters"));
}
