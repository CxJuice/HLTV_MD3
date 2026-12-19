import { createElement } from "../../foundation/element.js";
function installHomeImageFallbacks(root) {
  const placeholders = /* @__PURE__ */ new WeakMap();
  const recover = (image) => {
    placeholders.get(image)?.remove();
    placeholders.delete(image);
    delete image.dataset.md3ImageFailed;
  };
  const fail = (image) => {
    if (!(image instanceof HTMLImageElement) || image.closest(".md3n-home-match-engine") || placeholders.has(image)) return;
    if (image.classList.contains("md3n-match-team-logo")) return; // The badge supplies its own initial.
    if (image.classList.contains("md3n-player-art-emblem")) {
      image.remove();
      return;
    }
    const placeholder = createElement("span", image.className + " md3n-image-placeholder");
    if (image.closest('.md3-editorial-media')) placeholder.classList.add('md3-editorial-placeholder');
    placeholder.setAttribute("aria-hidden", "true");
    placeholder.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3h16a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1 2v14h14V5H5Zm2 11 3-4 3 3 2-2 3 4H6l1-1Zm9-6a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"/></svg>';
    placeholders.set(image, placeholder);
    image.dataset.md3ImageFailed = "true";
    image.after(placeholder);
  };
  root.addEventListener("error", (event) => fail(event.target), true);
  root.addEventListener("load", (event) => {
    if (event.target instanceof HTMLImageElement && event.target.naturalWidth) recover(event.target);
  }, true);
  root.querySelectorAll("img").forEach((image) => {
    if (image.complete && image.naturalWidth === 0) fail(image);
  });
}
export {
  installHomeImageFallbacks
};
