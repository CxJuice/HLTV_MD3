import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { createIcon } from "../../foundation/svg.js";

export function homeStars(source) {
  const row = source.hasAttribute("stars") ? source : source.querySelector("[stars],.teambox[class*='-filter']") || source;
  const value = row.getAttribute("stars") ?? row.className.match(/\bstar(\d)-filter\b/)?.[1];
  return Math.min(5, Math.max(0, Number.parseInt(value, 10) || 0));
}

export function addHomeStars(card, event, stars) {
  card.dataset.stars = String(stars);
  if (!stars) return;
  const rating = createElement("span", "md3n-star-rating", "★".repeat(stars));
  rating.setAttribute("aria-label", stars + (stars === 1 ? " star" : " stars"));
  event.prepend(rating);
}

export function installStarFilter(section, subject, update) {
  const button = createNativeButton({ className: "md3n-star-filter" });
  const label = "Show starred " + subject + " only";
  button.setAttribute("aria-label", label);
  button.append(createIcon("M12 2.7 14.9 8.8 21.6 9.7 16.7 14.4 17.9 21 12 17.8 6.1 21 7.3 14.4 2.4 9.7 9.1 8.8Z"));
  function paint(enabled) {
    button.setAttribute("aria-pressed", String(enabled));
    button.title = enabled ? "Show all " + subject : label;
  }
  paint(false);
  button.addEventListener("click", () => {
    const enabled = button.getAttribute("aria-pressed") !== "true";
    paint(enabled);
    update(enabled);
    if (section.dataset.expanded === "false") section.dispatchEvent(new CustomEvent("md3-section-open"));
  });
  section.querySelector(".md3-card-header-actions").prepend(button);
}
