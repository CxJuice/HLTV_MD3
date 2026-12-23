import { pageFrame, PageResizeObserver, pageListen, pageCancelFrame } from "../../../core/resources.js";

// Only stack text below an image that can fill the whole card at this density.
function createHeroFitter(hero) {
  const image = hero?.querySelector(".md3n-home-hero-image");
  if (!image) return null;
  const copy = hero.querySelector(".md3n-home-hero-copy");
  let lastWidth, lastLimit;
  return () => {
    if (!image.naturalWidth) return;
    const width = hero.getBoundingClientRect().width;
    const limit = Math.floor(image.naturalWidth / Math.max(1, window.devicePixelRatio || 1));
    if (width === lastWidth && limit === lastLimit && hero.classList.contains("is-stacked")) return;
    lastWidth = width;
    if (limit !== lastLimit) {
      hero.style.setProperty("--md3-hero-limit", limit + "px");
      lastLimit = limit;
    }
    const compact = hero.clientWidth > limit;
    hero.classList.toggle("is-compact", compact);
    hero.classList.remove("is-stacked");
    if (compact) return;
    const photo = image.getBoundingClientRect();
    const text = copy.getBoundingClientRect();
    if (text.top < photo.bottom && text.height > photo.height + 0.5) {
      hero.classList.add("is-stacked");
    }
  };
}

function installHomeResponsiveActions(root) {
  const hero = root.querySelector(".md3n-home-hero");
  const fitHero = createHeroFitter(hero);
  const events = new AbortController();
  let frame = 0;
  const sync = () => {
    if (!root.isConnected) {
      observer.disconnect();
      events.abort();
      return;
    }
    fitHero?.();
  };
  const queue = () => {
    if (!frame) frame = pageFrame(() => {
      frame = 0;
      sync();
    });
  };
  const observer = new PageResizeObserver(queue);
  observer.observe(root);
  if (fitHero) {
    observer.observe(hero);
    pageListen(hero.querySelector(".md3n-home-hero-image"), "load", queue, { signal: events.signal });
  }
  pageListen(window, "resize", queue, { passive: true, signal: events.signal });
  pageListen(window, "pagehide", () => {
    observer.disconnect();
    events.abort();
    pageCancelFrame(frame);
  }, { once: true });
}
export {
  installHomeResponsiveActions
};
