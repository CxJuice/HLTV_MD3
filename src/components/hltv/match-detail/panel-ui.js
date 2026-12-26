import { bilingual } from "../../../core/language.js";
import { PageMutationObserver } from "../../../core/resources.js";
import { createElement } from "../../foundation/element.js";
import { createSegmentedButton } from "../../selection/segmented-button.js";
import { createLiveMapMode } from "./live-map-mode.js";

// Scorebot owns the match session, playback clock and all Preact refs. Keep its
// nodes in place, including the game log's measured rows and the PiP portal.
export function installLivePanel(host, bindRatings) {
  const syncMapMode = createLiveMapMode(host);
  const modes = createElement("div", "md3-live-modes");
  modes.setAttribute("role", "group");
  modes.setAttribute("aria-label", bilingual("Scoreboard view", "记分板视图"));
  let holder, buttons = [];
  function sync() {
    for (const [i, button] of buttons.entries()) {
      const selected = button.classList.contains("active");
      modes.children[i].setAttribute("aria-pressed", String(selected));
    }
  }
  const modeObserver = new PageMutationObserver(() => {
    if (buttons.length !== holder.querySelectorAll(".pro-toggle").length ||
        buttons.some(button => !holder.contains(button)) || modes.parentNode !== holder) attachModes();
    else sync();
  });
  function attachModes() {
    const next = host.querySelector(".scoreboard .pro-toggle-holder");
    const targets = Array.from(next?.querySelectorAll(".pro-toggle") || []);
    if (next === holder && targets.length === buttons.length && targets.every((node, i) => buttons[i] === node)
        && (!buttons.length || modes.parentNode === next)) return;
    modeObserver.disconnect();
    modes.remove();
    modes.replaceChildren();
    holder = next;
    buttons = targets;
    if (!holder || !buttons.length) return;
    for (const target of buttons) {
      const text = target.textContent.trim();
      const label = text === "Normal" ? bilingual(text, "普通") : text === "Advanced" ? bilingual(text, "高级") : text;
      modes.append(createSegmentedButton({ label, onClick: () => {
        if (!target.classList.contains("active")) target.click();
      } }));
    }
    holder.append(modes);
    sync();
    modeObserver.observe(holder, { subtree: true, attributes: true, attributeFilter: ["class"], childList: true });
  }
  // The compact meter has logo titles but no visible team names. Keep its
  // exact probabilities, side colors and independent overtime chance.
  function syncMeter(meter) {
    for (const team of meter.querySelectorAll(".win-o-meter-team")) {
      const name = team.querySelector("img")?.title;
      if (name) team.dataset.md3Team = name;
      else delete team.dataset.md3Team;
    }
  }
  const meterObserver = new PageMutationObserver(() => {
    if (meter) syncMeter(meter);
  });
  let meter;
  function attachMeter() {
    const next = host.querySelector(".win-o-meter:not(.with-tabs)");
    if (meter === next) return;
    meterObserver.disconnect();
    meter = next;
    if (!meter) return;
    syncMeter(meter);
    meterObserver.observe(meter, { childList: true, subtree: true, attributes: true, attributeFilter: ["title"] });
  }
  function labelTools(menu) {
    const names = {
      "Show minimap": "显示小地图", "Live 2D map": "实时二维地图",
      "Show score bar": "显示比分栏", "Auto zoom": "自动缩放",
      "Show weapons": "显示武器", "Show players": "显示选手"
    };
    for (const label of menu.querySelectorAll(".gamelog-2d-settings-item > span:last-child")) {
      const text = label.textContent.trim();
      if (Object.hasOwn(names, text)) label.textContent = bilingual(text, names[text]);
    }
  }
  function attach() {
    attachModes();
    attachMeter();
    // A late mount or map change can replace the entire scoreboard.
    bindRatings();
    host.querySelectorAll(".gamelog-2d-settings-menu").forEach(labelTools);
    syncMapMode();
  }
  attach();
  // Ignore character data, marker transforms, kills and clock ticks.
  const structure = ".scorebot,.scoreboard,.pro-toggle-holder,.pro-toggle,.win-o-meter,.win-o-meter-team,.gamelog-2d-settings-menu," +
    ".live-demo-stage,.gamelog-2d-settings-toggle,.live-demo-minimap-frame,.gamelog-2d-mini-map,.gamelog-2d-zoom-viewport";
  new PageMutationObserver(records => {
    for (const change of records) {
      if (change.target === holder) continue;
      for (const node of [...change.addedNodes, ...change.removedNodes]) {
        if (node.nodeType === 1 && (node.matches(structure) ||
            node.childElementCount && !node.closest(".gamelog-body, .live-demo-roster, table.team") && node.querySelector(structure))) {
          attach();
          return;
        }
      }
    }
  }).observe(host, { subtree: true, childList: true });
}
