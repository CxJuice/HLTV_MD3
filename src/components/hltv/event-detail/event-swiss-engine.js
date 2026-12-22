import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
import { PageMutationObserver, pageClearTimeout, pageTimeout } from "../../../core/resources.js";

export const SWISS_SIMULATOR_SOURCE = "[data-multi-stage-simulator-json], [data-multi-stage-simulator-html-json], [data-swiss-simulator-json]";
export function swissDataAttribute(trigger) {
  if (trigger.hasAttribute("data-multi-stage-simulator-html-json")) return "data-multi-stage-simulator-html-json";
  return trigger.hasAttribute("data-multi-stage-simulator-json") ? "data-multi-stage-simulator-json" : "data-swiss-simulator-json";
}
const engineSelector = ".swiss-base-style > .swiss-round, .multi-stage-simulator .stage-tab";

export function createSwissEngine(host, trigger, { onUpdate, onUnavailable }) {
  const dataAttribute = swissDataAttribute(trigger);
  const multi = dataAttribute.startsWith("data-multi-stage-");
  const embedAttribute = dataAttribute.replace(/-json$/, "-embed-container");
  const mount = createElement("div", "md3ed-swiss-engine-mount");
  mount.setAttribute("aria-hidden", "true");
  mount.setAttribute(dataAttribute, trigger.getAttribute(dataAttribute));
  const embed = createElement("div");
  embed.setAttribute(embedAttribute, "");
  mount.append(embed);
  const originalEmbed = trigger.querySelector(`[${embedAttribute}]`);
  let engine, frame, timer, deadline, attemptAt = 0, nextClick = 0;
  const observer = new PageMutationObserver(() => {
    if (!host.isConnected) observer.disconnect();
    else if (engine) onUpdate(engine);
    else probe();
  });

  function connect(surface) {
    if (!surface?.querySelector(engineSelector)) return false;
    engine = surface;
    pageClearTimeout(timer);
    observer.disconnect();
    observer.observe(engine, { subtree: true, childList: true, attributes: true, characterData: true });
    onUpdate(engine);
    return true;
  }

  function beginFrame() {
    const nativeUrl = new URL(location.href);
    nativeUrl.searchParams.set("hltv-md3-source", "1");
    nativeUrl.searchParams.delete("hltv-md3-open-simulator");
    nativeUrl.hash = originalEmbed ? "" : "simulator";
    frame = createElement("iframe", "md3ed-swiss-engine-mount");
    frame.src = nativeUrl.href;
    frame.title = "HLTV pairing engine";
    frame.tabIndex = -1;
    frame.setAttribute("aria-hidden", "true");
    host.append(frame);
  }

  function probe() {
    if (engine || !host.isConnected) return;
    if (connect(originalEmbed) || connect(embed)) return;
    const now = performance.now();
    if (now >= deadline) {
      pageClearTimeout(timer);
      observer.disconnect();
      frame?.remove();
      frame = null;
      mount.remove();
      deadline = 0;
      onUnavailable();
      return;
    }
    // Parsed SPA pages lack their page-specific scripts. A same-origin source
    // document can initialize HLTV's engine without exposing its UI.
    if (multi && !frame && now - attemptAt >= 1500) beginFrame();
    if (frame) {
      const source = frame.contentDocument;
      if (connect(source?.querySelector(`[${embedAttribute}]`)) ||
          connect(source?.querySelector(".multistage-simulator-lightbox"))) return;
      if (source && source.readyState !== "loading" && now >= nextClick) {
        const sourceTrigger = source.querySelector(`[${dataAttribute}]`);
        if (sourceTrigger && !sourceTrigger.querySelector(`[${embedAttribute}]`) &&
            !source.querySelector(".multistage-simulator-lightbox")) sourceTrigger.click();
        nextClick = now + 500;
      }
    }
    pageClearTimeout(timer);
    timer = pageTimeout(probe, 250);
  }

  return {
    open() {
      if (engine) {
        onUpdate(engine);
        return;
      }
      if (deadline) return;
      attemptAt = performance.now();
      deadline = attemptAt + 12000;
      if (originalEmbed) observer.observe(originalEmbed, { subtree: true, childList: true });
      // The dedicated Major page already owns a live embed. A second mount
      // would run two independent simulators with different stage selections.
      if (!originalEmbed) {
        observer.observe(embed, { subtree: true, childList: true });
        host.append(mount);
      }
      probe();
    },
  };
}
