import { createElement } from "../../foundation/element.js";
import { createIconButton } from "../../actions/icon-button.js";
import { PageResizeObserver, pageFrame } from "../../../core/resources.js";

export function createEventSwissLegend() {
  const legend = createElement("div", "md3ed-swiss-legend");
  legend.append(createElement("span", "is-win", "Win"), createElement("span", "is-loss", "Loss"));
  return legend;
}

function createEventSwissScrollControls(scroll) {
  const controls = createElement("div", "md3ed-swiss-scroll-controls");
  controls.setAttribute("role", "group");
  controls.setAttribute("aria-label", "Browse Swiss rounds");
  const previous = createIconButton({ className: "md3ed-swiss-scroll-button", label: void 0 });
  const next = createIconButton({ className: "md3ed-swiss-scroll-button", label: void 0 });
  [previous, next].forEach((button, index) => {
    button.setAttribute("aria-label", index ? "Next rounds" : "Previous rounds");
    const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icon.setAttribute("viewBox", "0 0 24 24");
    icon.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(icon.namespaceURI, "path");
    path.setAttribute("d", index ? "m13 5-1.4 1.4 4.6 4.6H4v2h12.2l-4.6 4.6L13 19l7-7Z" : "m11 19 1.4-1.4L7.8 13H20v-2H7.8l4.6-4.6L11 5l-7 7Z");
    icon.append(path);
    button.append(icon);
    button.addEventListener("click", () => scroll.scrollBy({ left: (index ? 1 : -1) * Math.max(230, scroll.clientWidth * 0.75), behavior: matchMedia("(prefers-reduced-motion:reduce)").matches ? "instant" : "smooth" }));
  });
  const status = createElement("span", "md3ed-swiss-scroll-status");
  const sync = () => {
    const rounds = scroll.firstElementChild?.querySelectorAll(":scope > .md3ed-swiss-round").length || 0;
    const label = rounds > 1 ? `Rounds 1–${rounds}` : rounds === 1 ? "Round 1" : "";
    if (status.textContent !== label) status.textContent = label;
    controls.hidden = rounds < 2 || scroll.scrollWidth <= scroll.clientWidth + 1;
    previous.disabled = scroll.scrollLeft < 2;
    next.disabled = scroll.scrollWidth - scroll.clientWidth - scroll.scrollLeft < 2;
  };
  controls.append(previous, status, next);
  scroll.addEventListener("scroll", sync, { passive: true });
  const resize = new PageResizeObserver(() => {
    if (!scroll.isConnected) resize.disconnect();
    else sync();
  });
  resize.observe(scroll);
  scroll.addEventListener("md3-swiss-rounds-changed", sync);
  pageFrame(sync);
  return controls;
}
export {
  createEventSwissScrollControls
};
