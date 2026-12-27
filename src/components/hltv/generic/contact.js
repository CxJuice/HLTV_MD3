import { createNativeButton } from "../../actions/native-button.js";
import { installGenericPageStyles } from "./styles.js";

// Category links have no href. Keep the original form, its native validation,
// date picker and submission target in place when changing sections.
export function prepareContactPage(root) {
  installGenericPageStyles();
  const nav = root.querySelector(".contact-nav");
  if (!nav) return;
  const sections = Array.from(root.querySelectorAll(".contact-section"));
  const items = Array.from(nav.querySelectorAll(".contact-box[data-content-id]"), link => ({
    label: link.textContent.trim(),
    panel: sections.find(section => section.id === link.dataset.contentId)
  }));
  if (!items.length || items.some(item => !item.panel)) return;
  nav.setAttribute("role", "group");
  nav.setAttribute("aria-label", "Contact categories");
  const buttons = items.map(({ label, panel }) => {
    const button = createNativeButton({ className: "md3-contact-choice", label });
    button.setAttribute("aria-controls", panel.id);
    button.setAttribute("aria-expanded", String(!panel.classList.contains("hidden") && !panel.hidden));
    button.addEventListener("click", () => {
      const expanded = button.getAttribute("aria-expanded") === "true";
      const target = expanded ? sections.find(section => !section.id) || panel : panel;
      for (const section of sections) {
        section.hidden = section !== target;
        section.classList.toggle("hidden", section.hidden);
      }
      buttons.forEach((item, i) => item.setAttribute("aria-expanded", String(items[i].panel === target)));
    });
    return button;
  });
  nav.replaceChildren(...buttons);
  root.classList.add("md3-contact-page");

  // Flatpickr opens its calendar under body, outside the mounted form.
  // Use DOM state so this works across userscript isolation boundaries.
  function showCalendar(event) {
    if (!event.target.matches("input.flatpickr-input")) return;
    const calendar = root.ownerDocument.querySelector("body > .flatpickr-calendar.open");
    if (calendar) calendar.dataset.hltvMd3Ui = "true";
  }
  root.addEventListener("focusin", showCalendar);
  root.addEventListener("click", showCalendar);
}
