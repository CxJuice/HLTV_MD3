import { bilingual } from "../../../core/language.js";
import { pageFrame, pageListen } from "../../../core/resources.js";
import { createElement } from "../../foundation/element.js";
import { createSegmentedButton } from "../../selection/segmented-button.js";

function isLiveOption(item) {
  const label = item?.lastElementChild?.textContent.trim();
  return label === "Live 2D map" || label === "实时二维地图";
}

// Scorebot owns both the preference and the socket. Enabling the preference
// doesn't guarantee positions: the log radar stays mounted until they arrive.
export function createLiveMapMode(host) {
  const controls = createElement("span", "md3-map-controls");
  const status = createElement("span", "md3-map-status");
  status.setAttribute("role", "status");
  const modes = createElement("span", "md3-map-modes");
  modes.setAttribute("role", "group");
  modes.setAttribute("aria-label", bilingual("Map mode", "地图模式"));
  const log = createSegmentedButton({ label: bilingual("Log map", "日志地图"), onClick: () => select(false) });
  const live = createSegmentedButton({ label: bilingual("Live 2D", "实时地图"), onClick: () => select(true) });
  modes.append(log, live);
  controls.append(status, modes);

  let attempted = false, requested, opening = false;
  const nativeProps = () => host.__k?.__k?.[0]?.props;
  function render() {
    log.setAttribute("aria-pressed", String(requested === false));
    live.setAttribute("aria-pressed", String(requested === true));
    const waiting = requested && !host.querySelector(".gamelog-2d-zoom-viewport");
    const message = !waiting ? "" : host.querySelector(".gamelog-2d-mini-map")
      ? bilingual("Waiting for positions", "等待坐标") : bilingual("Map hidden", "地图已隐藏");
    if (status.textContent !== message) status.textContent = message;
  }

  // Userscript isolation can hide Preact props. Use the actual menu option
  // in that case, never a positional index (the menu changes between modes).
  function select(enabled) {
    if (opening) return;
    const props = nativeProps();
    if (typeof props?.toggleLiveDemo === "function" && typeof props.liveDemoOn === "boolean") {
      if (props.liveDemoOn !== enabled) props.toggleLiveDemo();
      requested = enabled;
      render();
      return;
    }
    const gear = host.querySelector(".gamelog-2d-settings-toggle");
    if (!gear) return;
    const opened = gear.getAttribute("aria-expanded") !== "true";
    opening = true;
    if (opened) gear.click();
    pageFrame(() => {
      opening = false;
      if (!host.contains(gear)) return;
      const option = Array.from(gear.parentElement.querySelectorAll(".gamelog-2d-settings-item")).find(isLiveOption);
      if (option) {
        if (option.getAttribute("aria-checked") !== String(enabled)) option.click();
        requested = enabled;
        render();
      } else {
        requested = undefined;
        controls.remove();
      }
      if (opened && host.contains(gear) && gear.getAttribute("aria-expanded") === "true") gear.click();
    });
  }
  pageListen(host, "click", event => {
    const item = event.target.closest?.(".gamelog-2d-settings-item");
    if (!isLiveOption(item)) return;
    attempted = true;
    requested = item.getAttribute("aria-checked") !== "true";
    render();
  }, true);

  return function syncMapMode() {
    const heading = host.querySelector(".headline:has(+ .live-demo-stage)");
    if (!heading || !host.querySelector(".gamelog-2d-settings-toggle")) return;
    const props = nativeProps();
    if (!props?.toggleLiveDemo && !host.dataset.liveDemoScript) {
      controls.remove();
      return;
    }
    if (typeof props?.liveDemoOn === "boolean") requested = props.liveDemoOn;
    else if (host.querySelector(".gamelog-2d-zoom-viewport")) requested = true;
    if (!attempted) {
      attempted = true;
      if (!requested) select(true);
    }
    if (requested == null || !host.contains(heading)) return;
    if (controls.parentNode !== heading) heading.append(controls);
    render();
  };
}
