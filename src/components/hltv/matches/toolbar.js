import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";

export function buildMatchesToolbar(sidebar, hasCalendar, hasFilters) {
  const trigger = createNativeButton({ className: "md3m-mobile-filter" });
  const label = hasCalendar ? (hasFilters ? "Dates and filters" : "Match dates") : "Filters";
  sidebar.id = "md3m-match-filters";
  trigger.setAttribute("aria-controls", sidebar.id);
  trigger.setAttribute("aria-expanded", "false");
  trigger.append(createElement("span", "", label));
  const chevron = createElement("span", "md3m-filter-chevron");
  chevron.setAttribute("aria-hidden", "true");
  trigger.append(chevron);
  const back = createNativeButton({ className: "md3m-return-to-matches" });
  back.textContent = "Back to matches";
  sidebar.append(back);

  function setOpen(open) {
    trigger.setAttribute("aria-expanded", String(open));
    if (!open) {
      trigger.focus({ preventScroll: true });
      trigger.scrollIntoView({ block: "start", behavior: "instant" });
    }
  }
  trigger.addEventListener("click", () => setOpen(trigger.getAttribute("aria-expanded") !== "true"));
  back.addEventListener("click", () => setOpen(false));
  function onEscape(event) {
    if (event.key === "Escape" && !event.defaultPrevented && trigger.offsetWidth && trigger.getAttribute("aria-expanded") === "true") setOpen(false);
  }
  trigger.addEventListener("keydown", onEscape);
  sidebar.addEventListener("keydown", onEscape);
  return trigger;
}
