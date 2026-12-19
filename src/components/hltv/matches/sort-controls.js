import { createElement } from "../../foundation/element.js";
import { createIconButton } from "../../actions/icon-button.js";
export function syncMatchStar(star, active) {
  if (!star) return;
  star.classList.toggle("is-active", active);
  star.selected = active;
  star.title = active ? "Show all star ratings" : "Show starred matches only";
  star.setAttribute("aria-label", "Starred matches only");
  star.querySelector("path")?.setAttribute("fill", active ? "currentColor" : "none");
}
function buildMatchesSortControls(source, onChange) {
  const toolbar = createElement("div", "md3m-toolbar-controls md3m-filter-sort-controls");
  const sort = createElement("div", "md3m-sort-control");
  sort.append(createElement("span", "md3m-sort-label", "Sort by"));
  const segment = createElement("div", "md3m-sort-segment");
  const appendIcon = (button, path, outlined = false) => {
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("width", "20");
    icon.setAttribute("height", "20");
    icon.setAttribute("aria-hidden", "true");
    const shape = document.createElementNS("http://www.w3.org/2000/svg", "path");
    shape.setAttribute("d", path);
    if (outlined) {
      shape.setAttribute("fill", "none");
      shape.setAttribute("stroke", "currentColor");
      shape.setAttribute("stroke-width", "1.8");
      shape.setAttribute("stroke-linecap", "round");
      shape.setAttribute("stroke-linejoin", "round");
    } else {
      shape.setAttribute("fill", "currentColor");
    }
    icon.append(shape);
    button.append(icon);
    return shape;
  };
  const originalToggles = Array.from(source?.querySelectorAll("[matches-sort-by-toggle]") || []);
  const initiallyActive = originalToggles.find((item) => item.classList.contains("active")) || originalToggles.find((item) => item.hasAttribute("data-relevancy")) || originalToggles[0];
  originalToggles.forEach((native) => {
    const timeSort = native.hasAttribute("data-chronologically");
    const button = createIconButton({ className: "md3m-sort-button", label: void 0 });
    button.dataset.md3SortTime = String(timeSort);
    button.setAttribute("type", "button");
    button.setAttribute("aria-label", timeSort ? "Sort matches by time" : "Sort matches by event");
    button.title = timeSort ? "Sort by time" : "Sort by event";
    button.setAttribute("aria-pressed", String(native === initiallyActive));
    if (native === initiallyActive) button.classList.add("is-active");
    appendIcon(button, timeSort ? "M12 2a10 10 0 1 0 10 10A10.01 10.01 0 0 0 12 2Zm0 18a8 8 0 1 1 8-8 8.01 8.01 0 0 1-8 8Zm1-13h-2v6l5.2 3.1 1-1.7-4.2-2.5Z" : "M19 4h-1V2h-2v2H8V2H6v2H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Zm0 15H5V9h14v10ZM7 11h3v3H7v-3Zm5 0h3v3h-3v-3Zm5 0h2v3h-2v-3Z");
    button.addEventListener("click", () => {
      native.click();
      segment.querySelectorAll(".md3m-sort-button").forEach((item) => {
        item.classList.toggle("is-active", item === button);
        item.setAttribute("aria-pressed", String(item === button));
      });
      onChange();
    });
    segment.append(button);
  });
  sort.append(segment);
  toolbar.append(sort);
  const nativeStar = Array.from(source?.querySelectorAll("[star-filter-icon]") || []).find((item) => item.style.display !== "none");
  if (nativeStar) {
    const checkbox = source.closest(".matches-v4")?.querySelector("#star-selected");
    const star = createIconButton({ className: "md3m-toolbar-button md3m-filter-icon-button", toggle: true });
    star.setAttribute("type", "button");
    const starPath = "M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z";
    appendIcon(star, starPath, true);
    const currentIcon = () => Array.from(source.querySelectorAll("[star-filter-icon]")).find((item) => item.style.display !== "none");
    const sync = () => syncMatchStar(star, checkbox?.checked ?? (currentIcon()?.getAttribute("star-filter-icon") === "enable"));
    sync();
    star.addEventListener("click", () => {
      (checkbox || currentIcon())?.click();
      sync();
      onChange();
    });
    toolbar.append(star);
  }
  return toolbar;
}
export {
  buildMatchesSortControls
};
