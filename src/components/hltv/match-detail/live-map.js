import { PageResizeObserver, PageMutationObserver, pageListen } from "../../../core/resources.js";
import { liveMapFit } from "./live-map-fit.js";

export function fitLiveMap(mount) {
  if (!PageResizeObserver) return;
  const selector = ".gamelog-2d-mini-map:is(.desktopView,.smartphoneView) .gamelog-2d-zoom-viewport, " +
    ".live-demo-minimap-frame > .gamelog-2d-mini-map:is(.desktopView,.smartphoneView)";
  let camera, layer;
  const measure = () => {
    if (!layer?.isConnected || !mount.contains(layer)) return;
    if (camera.classList.contains("gamelog-2d-mini-map")) {
      // In log mode HLTV projects world coordinates onto the entire radar width.
      // Fit the image and its points together, using the untransformed layer.
      const available = camera.clientHeight - 20;
      const height = layer.offsetHeight;
      if (available > 0 && height > 0) {
        layer.style.setProperty("--md3-log-scale", String(Math.min(1, available / height)));
      }
      return;
    }
    const fit = liveMapFit({
      width: camera.clientWidth,
      height: Number.parseFloat(camera.style.height),
      mapWidth: layer.offsetWidth,
      mapHeight: layer.offsetHeight,
      screenHeight: window.innerHeight,
      phone: !!camera.closest(".smartphoneView")
    });
    if (!fit) return;
    const surface = camera.closest(".gamelog,.live-demo-phone-map");
    if (!surface) return;
    surface.style.setProperty("--md3-map-area", fit.area + "px");
    surface.style.setProperty("--md3-map-fit", String(fit.scale));
    surface.style.setProperty("--md3-map-pan", fit.panX + "px " + fit.panY + "px");
  };
  const sizes = new PageResizeObserver(measure);
  // The live client swaps the whole minimap when changing rounds or modes.
  // Ignore updates to the feed, player markers and the camera's inline styles.
  const connect = (records) => {
    if (layer && mount.contains(layer)) return;
    if (!layer && records && !records.some(record => Array.from(record.addedNodes).some(node =>
      node.nodeType === 1 && (node.matches(".gamelog-2d-mini-map-map-container") ||
        node.querySelector(".gamelog-2d-mini-map-map-container"))))) return;
    if (layer) sizes.disconnect();
    camera = mount.querySelector(selector);
    layer = camera?.querySelector(".gamelog-2d-mini-map-map-container");
    if (!layer) return;
    sizes.observe(camera);
    sizes.observe(layer);
  };
  new PageMutationObserver(connect).observe(mount, { childList: true, subtree: true });
  pageListen(window, "resize", measure);
  connect();
}
