import { createElement } from "../../foundation/element.js";
import { nodeText } from "../../foundation/text.js";
import { createMaterialSegmentedButton, createMaterialSegmentedSet } from "../../selection/segmented-button.js";
import { createFilterChip } from "../../selection/chips.js";
import { pageTimeout, PageMutationObserver } from "../../../core/resources.js";
import { renderScoreboardPanels } from "./scoreboard-panels.js";

// Older match pages expose individual widgets without a live Scorebot host.
// Keep their controls connected and invalidate only when the source changes.
function snapshotPart(node) {
  if (!node) return "";
  const images = Array.from(node.querySelectorAll("img"), img => img.currentSrc || img.getAttribute("src") || "");
  const styles = Array.from(node.querySelectorAll("[style]"), item => item.getAttribute("style"));
  return [node.className, nodeText(node), images, styles].join("|");
}

function createControls(sourceBoard, header) {
  const actions = createElement("div", "md3md-scoreboard-actions");
  const sourceModes = Array.from(sourceBoard.querySelectorAll(".pro-toggle-holder .pro-toggle"));
  const modes = sourceModes.length ? createMaterialSegmentedSet({ className: "md3md-scoreboard-modes", ariaLabel: "Scoreboard view" }) : null;
  const buttons = sourceModes.map((sourceMode) => {
    const button = createMaterialSegmentedButton({
      className: "md3md-segment", label: nodeText(sourceMode), selected: sourceMode.classList.contains("active")
    });
    button.addEventListener("click", () => sourceMode.click());
    modes.append(button);
    return button;
  });
  if (modes) actions.append(modes);
  const sourceMinimapToggle = sourceBoard.querySelector(".hide-minimap-toggle");
  let minimapButton;
  if (sourceMinimapToggle) {
    minimapButton = createFilterChip({ className: "md3md-segment md3md-minimap-toggle", label: "Hide minimap" });
    minimapButton.addEventListener("click", () => sourceMinimapToggle.click());
    actions.append(minimapButton);
  }
  if (actions.childElementCount) header.append(actions);
  return function syncControls(gameLog) {
    sourceModes.forEach((sourceMode, index) => {
      const button = buttons[index];
      button.selected = sourceMode.classList.contains("active");
      button.setAttribute("aria-pressed", String(button.selected));
    });
    const minimapVisible = Boolean(gameLog?.querySelector(".gamelog-2d-mini-map"));
    if (minimapButton) {
      minimapButton.label = minimapVisible ? "Hide minimap" : "Show minimap";
      minimapButton.selected = minimapVisible;
      minimapButton.setAttribute("aria-pressed", String(minimapVisible));
    }
    return [...sourceModes.map(mode => mode.className), sourceMinimapToggle?.className].join("|");
  };
}

export function mountFallbackScoreboard({ source, sourceBoard, section, header, updateStats }) {
  const syncControls = createControls(sourceBoard, header);
  const content = createElement("div", "md3md-live-content");
  section.append(content);
  let refreshTimer = 0;
  let lastSnapshot = "";
  const render = () => {
    refreshTimer = 0;
    const scoreboardData = sourceBoard.querySelector(".scoreboard .standard-box.backgroundContainer");
    const gameLog = sourceBoard.querySelector(".standard-box.gamelog");
    const winMeter = sourceBoard.querySelector(".win-o-meter");
    const snapshot = [scoreboardData, gameLog, winMeter].map(snapshotPart).join("\n") + "|" + syncControls(gameLog);
    if (snapshot === lastSnapshot) return;
    lastSnapshot = snapshot;
    updateStats?.(sourceBoard);
    renderScoreboardPanels(content, source, scoreboardData, gameLog, winMeter);
  };
  const scheduleRender = () => {
    if (refreshTimer) return;
    refreshTimer = pageTimeout(render, 180);
  };
  render();
  const renderSourceSelector = ".scoreboard, .standard-box.gamelog, .win-o-meter, .pro-toggle-holder, .hide-minimap-toggle";
  const hasRenderSource = (node) => node instanceof Element && (node.matches(renderSourceSelector) || Boolean(node.querySelector(renderSourceSelector)));
  const observer = new PageMutationObserver((records) => {
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (!target) continue;
      if (record.type === "attributes" && record.attributeName === "style" && !target.matches(".win-o-meter-line")) continue;
      if (target.closest(renderSourceSelector)) {
        scheduleRender();
        return;
      }
      if (record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(hasRenderSource)) {
        scheduleRender();
        return;
      }
    }
  });
  observer.observe(sourceBoard, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "style", "src", "aria-hidden", "width", "height"]
  });
  return { section, observer };
}
