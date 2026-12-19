import { pageFrame, PageResizeObserver, pageListen, pageCancelFrame } from "../../../core/resources.js";

// News banners contain lettering at both edges. Keep the full image and
// move longer copy below it when it would make the side-by-side row taller.
function createHeroFitter(hero) {
  const image = hero?.querySelector(".md3n-home-hero-image");
  if (!image) return null;
  const copy = hero.querySelector(".md3n-home-hero-copy");
  let lastWidth;
  return () => {
    if (!image.naturalWidth) return;
    const width = hero.getBoundingClientRect().width;
    if (width === lastWidth && hero.classList.contains("is-stacked")) return;
    lastWidth = width;
    hero.classList.remove("is-stacked");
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
  const matches = root.querySelector(".md3n-match-module");
  const badges = matches?.querySelector(".md3n-match-badges");
  const events = new AbortController();
  let frame = 0;
  const sync = () => {
    if (!root.isConnected) {
      observer.disconnect();
      events.abort();
      return;
    }
    fitHero?.();
    if (badges) {
      const host = matches.querySelector(matches.clientWidth < 450 ? ".md3n-module-content" : ".md3-card-header-actions");
      if (host && badges.parentElement !== host) host.prepend(badges);
    }
    const gutter = document.documentElement.clientWidth - root.getBoundingClientRect().right;
    const inline = String(gutter < 56);
    if (root.dataset.md3FabInline !== inline) root.dataset.md3FabInline = inline;
    document.documentElement.style.setProperty("--md3n-home-fab-right", `${Math.max(4, Math.floor((gutter - 48) / 2))}px`);
  };
  const queue = () => {
    if (!frame) frame = pageFrame(() => {
      frame = 0;
      sync();
    });
  };
  const observer = new PageResizeObserver(queue);
  observer.observe(root);
  if (badges) observer.observe(matches);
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
