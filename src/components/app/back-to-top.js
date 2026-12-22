import { createFab } from "../actions/fab.js";

import { pageFrame, pageListen } from "../../core/resources.js";
function installBackToTop() {
  if (document.getElementById("hltv-md3-back-to-top")) return;
  const button = createFab({ className: "", label: void 0 });
  button.id = "hltv-md3-back-to-top";
  button.type = "button";
  button.setAttribute("aria-label", "Back to top");
  button.title = "Back to top";
  button.innerHTML = '<svg slot="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4a1 1 0 0 1 .71.29l6 6a1 1 0 0 1-1.42 1.42L13 7.41V20a1 1 0 1 1-2 0V7.41l-4.29 4.3a1 1 0 0 1-1.42-1.42l6-6A1 1 0 0 1 12 4Z"/></svg>';
  button.addEventListener("click", () => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  document.body.append(button);
  let visible;
  let updatePending = false;
  const update = () => {
    if (updatePending) return;
    updatePending = true;
    pageFrame(() => {
      updatePending = false;
      const nextVisible = window.scrollY > 560;
      if (nextVisible === visible) return;
      visible = nextVisible;
      button.setAttribute("data-visible", String(visible));
      button.inert = !visible;
    });
  };
  pageListen(window, "scroll", update, { passive: true });
  update();
}
export {
  installBackToTop
};
