import { createTabPanel } from "../../navigation/tab-panel.js";
import { eventSourceJson } from "./event-source-json.js";
import { location } from "../../../core/navigation.js";
import { createTabBar } from "../../navigation/tabs.js";
import { assignTabIdentity, createTab } from "../../navigation/tab.js";
import { createElement } from "../../foundation/element.js";
import { createEventSwissLegend, createEventSwissScrollControls } from "./event-swiss-scroll-controls.js";
import { createButton, createPillAction } from "../../actions/button.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createChipSet } from "../../selection/chips.js";
import { createMaterialList } from "../../collections/list.js";
import { installEventSwissArrows } from "./event-swiss-arrows.js";
import { createSwissOutcomeTeam } from "./event-swiss-team.js";
import { pageFrame } from "../../../core/resources.js";
import { createLinearProgress } from "../../communication/progress.js";
import { nextComponentId } from "../../foundation/id.js";
import { createSwissEngine, SWISS_SIMULATOR_SOURCE, swissDataAttribute } from "./event-swiss-engine.js";
import { buildSwissPlayoffView, createSwissChoice } from "./event-swiss-playoffs.js";
function createSwissSimulator(host, trigger) {
  const attribute = swissDataAttribute(trigger);
  const multi = attribute.startsWith("data-multi-stage-");
  const data = eventSourceJson(trigger, attribute);
  const teams = multi ? (data?.swissStages || []).flatMap((stage) => stage.group?.teams || []) : data?.teams || [];
  const teamNames = /* @__PURE__ */ new Map();
  const teamImages = /* @__PURE__ */ new Map();
  teams.forEach((team) => {
    const lightSrc = team.teamLogo?.dayLogoURL, darkSrc = team.teamLogo?.nightLogoURL;
    if (lightSrc || darkSrc) teamImages.set(team.teamName, { src: lightSrc || darkSrc, lightSrc: lightSrc || darkSrc, darkSrc: darkSrc || lightSrc });
    [team.teamLogo?.dayLogoURL, team.teamLogo?.nightLogoURL].filter(Boolean).forEach((url) => {
      try {
        teamNames.set(new URL(url, location.href).pathname, team.teamName);
      } catch (_) {
      }
    });
  });
  const simulator = createElement("div", "md3ed-swiss-simulator-panel");
  const stageTabs = createTabBar({ className: "md3ed-swiss-tabs md3ed-sim-stage-tabs", label: "Tournament stage" });
  stageTabs.hidden = true;
  const stagePanel = createElement("div", "md3ed-sim-stage-panel");
  stagePanel.id = nextComponentId("md3-sim-stage");
  const actions = createElement("div", "md3ed-sim-stage-actions");
  actions.hidden = true;
  const legend = createEventSwissLegend();
  legend.hidden = true;
  const intro = createElement("p", "md3ed-chart-caption", "Select a team to choose the winner of a match.");
  const feedback = createElement("p", "md3ed-swiss-feedback");
  feedback.setAttribute("role", "status");
  const progress = createLinearProgress({ indeterminate: true, ariaLabel: "Loading pairing engine" });
  progress.hidden = true;
  const retry = createButton({ label: "Retry", variant: "tonal" });
  retry.hidden = true;
  retry.addEventListener("click", () => open());
  const simScroll = createElement("div", "md3ed-chart-scroll md3ed-simulator-scroll");
  simScroll.setAttribute("role", "region");
  simScroll.setAttribute("aria-label", "Interactive Swiss simulator");
  simScroll.tabIndex = 0;
  const scrollControls = createEventSwissScrollControls(simScroll);
  scrollControls.hidden = true;
  stagePanel.append(intro, actions, legend, feedback, progress, retry, scrollControls, simScroll);
  simulator.append(stageTabs, stagePanel);
  let nativeEngine, renderPending = false, previousStage = -1;
  stageTabs.addEventListener("change", () => {
    nativeEngine?.querySelectorAll(".stage-tab")[stageTabs.activeTabIndex]?.click();
  });
  const nameOf = (teamSource) => {
    const text = sourceText(teamSource, [".team-name"]);
    if (text && text !== "?") return text;
    // Some stages have only one logo variant loaded, or a text-only team.
    for (const image of teamSource.querySelectorAll("img")) {
      const src = image.getAttribute("data-src") || image.getAttribute("src");
      if (!src) continue;
      try {
        const name = teamNames.get(new URL(src, location.href).pathname);
        if (name && name !== "?") return name;
      } catch { /* Use the logo label if the source is unavailable. */ }
    }
    const label = teamSource.querySelector("img[alt]:not([alt='']):not([alt='?'])")?.alt ||
      teamSource.querySelector("img[title]")?.title;
    return label && label !== "?" ? label : "TBD";
  };
  const imageOf = (source, name) => teamImages.get(name) ||
    sourceImage(source, "img:not(.night-only)", 32) || sourceImage(source, "img", 32);

  function buildStageChart(engine) {
    const chart = createElement("div", "md3ed-swiss-flow md3ed-simulator-flow");
    let selected = 0;
    engine.querySelectorAll(".swiss-base-style > .swiss-round").forEach((roundSource, roundIndex) => {
      const column = createElement("section", "md3ed-swiss-round");
      column.append(createElement("h3", "md3ed-swiss-round-title", `Round ${roundIndex + 1}`));
      const actions = createElement("div", "md3ed-sim-round-actions");
      const nativeActions = Array.from(roundSource.querySelectorAll(":scope > .swiss-buttons-panel > .swiss-button"));
      ["Reset", "Random", "Higher seed"].forEach((label, actionIndex) => {
        const nativeAction = nativeActions[actionIndex];
        if (!nativeAction) return;
        const button = createPillAction({ label, compact: true, className: "md3ed-sim-round-action" });
        button.setAttribute("aria-label", `${label} round ${roundIndex + 1}`);
        button.dataset.swissFocus = `action-${roundIndex}-${actionIndex}`;
        const known = Array.from(roundSource.querySelectorAll(".swiss-simulator-matchup:not(.tbd) .matchup-team")).some((team) => nameOf(team) !== "TBD");
        button.disabled = !known || nativeAction.classList.contains("disabled");
        button.addEventListener("click", () => nativeAction.click());
        actions.append(button);
      });
      column.append(actions);
      roundSource.querySelectorAll(".swiss-pool-wrapper").forEach((poolSource, poolIndex) => {
        const group = createElement("section", "md3ed-swiss-group");
        const record = sourceText(poolSource, [":scope > .swiss-pool-title"]).replace(/\s*[-–:]\s*/, ":");
        if (record) group.dataset.swissRecord = record;
        const [wins, losses] = record.split(":").map(Number);
        if (wins === 3) group.classList.add("is-advanced");
        if (losses === 3) group.classList.add("is-eliminated");
        group.append(createElement("h4", "md3ed-swiss-record", record + (wins === 3 ? " · Advance" : losses === 3 ? " · Eliminated" : "")));
        const matchSources = Array.from(poolSource.querySelectorAll(".swiss-simulator-matchup"));
        matchSources.forEach((matchSource, matchIndex) => {
          const match = createChipSet({ className: "md3ed-sim-match", ariaLabel: `${record} match ${matchIndex + 1}` });
          matchSource.querySelectorAll(":scope > .matchup-team").forEach((teamSource, teamIndex) => {
            const name = nameOf(teamSource);
            const winner = Boolean(teamSource.querySelector(".team-logo-container.winner"));
            const choice = createSwissChoice({
              name,
              image: imageOf(teamSource, name),
              source: teamSource,
              selected: winner,
              disabled: matchSource.classList.contains("tbd"),
              label: `Select ${name} as winner, ${record}, match ${matchIndex + 1}`,
              focusKey: `${roundIndex}-${poolIndex}-${matchIndex}-${teamIndex}`,
            });
            if (winner) selected += 1;
            match.append(choice);
          });
          group.append(match);
        });
        if (!matchSources.length) {
          const outcomes = createElement("div", "md3ed-swiss-outcome");
          const list = createMaterialList({ className: "md3ed-swiss-list", label: `Teams with a ${record} record` });
          poolSource.querySelectorAll(".swiss-simulator-team").forEach((teamSource) => {
            const name = nameOf(teamSource);
            const image = imageOf(teamSource, name);
            list.append(createSwissOutcomeTeam(name, image));
          });
          outcomes.append(list);
          group.append(outcomes);
        }
        column.append(group);
      });
      chart.append(column);
    });
    return { chart, selected };
  }

  function render() {
    renderPending = false;
    if (!nativeEngine?.isConnected || !host.isConnected) return;
    const nativeTabs = [...nativeEngine.querySelectorAll(".stage-tab")];
    const index = Math.max(0, nativeTabs.findIndex((tab) => tab.classList.contains("active")));
    if (nativeTabs.length) {
      if (stageTabs.children.length !== nativeTabs.length) {
        stageTabs.replaceChildren(...nativeTabs.map((tab, i) => assignTabIdentity(createTab({
          label: tab.textContent.trim(), panel: stagePanel.id, active: i === index,
        }))));
        createTabPanel({ element: stagePanel });
      }
      stageTabs.hidden = false;
      if (stageTabs.activeTabIndex !== index) stageTabs.activeTabIndex = index;
      stagePanel.setAttribute("aria-labelledby", stageTabs.children[index].id);
    }

    const active = document.activeElement;
    const focusKey = previousStage === index && simulator.contains(active) ? active.dataset.swissFocus : "";
    const scrollLeft = previousStage === index ? simScroll.scrollLeft : 0;
    previousStage = index;
    const reset = nativeEngine.querySelector(".swiss-group-actions .swiss-button");
    actions.replaceChildren();
    actions.hidden = !reset;
    if (reset) {
      const button = createButton({ label: reset.textContent.trim(), variant: "tonal", onClick: () => reset.click() });
      button.dataset.swissFocus = "stage-reset";
      actions.append(button);
    }
    const playoffs = nativeEngine.querySelector(".stage-tab-content .slotted-bracket");
    const { chart, selected } = playoffs ? buildSwissPlayoffView(playoffs, imageOf, nameOf) : buildStageChart(nativeEngine);
    simScroll.replaceChildren(chart);
    if (!playoffs) installEventSwissArrows(chart);
    simScroll.scrollLeft = scrollLeft;
    simScroll.dispatchEvent(new Event("md3-swiss-rounds-changed"));
    simScroll.setAttribute("aria-label", playoffs ? "Interactive playoff bracket" : "Interactive Swiss simulator");
    legend.hidden = Boolean(playoffs);
    progress.hidden = true;
    retry.hidden = true;
    feedback.textContent = selected === 1 ? "1 result selected." : `${selected} results selected.`;
    const replacement = focusKey && [...simulator.querySelectorAll("[data-swiss-focus]")].find((node) => node.dataset.swissFocus === focusKey);
    if (replacement && !replacement.disabled) {
      void replacement.updateComplete.then(() => {
        if (replacement.isConnected && !simulator.hidden && document.activeElement === document.body) replacement.focus({ preventScroll: true });
      });
    }
  }

  const engine = createSwissEngine(host, trigger, {
    onUpdate(surface) {
      nativeEngine = surface;
      if (!renderPending) {
        renderPending = true;
        pageFrame(render);
      }
    },
    onUnavailable() {
      progress.hidden = true;
      retry.hidden = false;
      feedback.textContent = "The HLTV pairing engine could not load.";
    },
  });
  function open() {
    if (!nativeEngine) {
      progress.hidden = false;
      retry.hidden = true;
      feedback.textContent = "Loading the HLTV pairing engine…";
    }
    engine.open();
  }
  return { simulator, open };
}

function installEventSwissSimulator(section, source, overview, overviewScroll) {
  const trigger = source.querySelector(SWISS_SIMULATOR_SOURCE);
  if (!trigger) return false;
  const tabs = createTabBar({ className: "md3ed-swiss-tabs", label: "Swiss stage view" });
  const overviewTab = createTab({ label: "Overview", active: true });
  const simulatorTab = createTab({ label: "Simulator" });
  overviewTab.id = "md3ed-swiss-overview-tab";
  simulatorTab.id = "md3ed-swiss-simulator-tab";
  overview.id = "md3ed-swiss-overview-panel";
  const { simulator, open } = createSwissSimulator(section, trigger);
  simulator.id = "md3ed-swiss-simulator-panel";
  simulator.hidden = true;
  for (const [tab, panel] of [[overviewTab, overview], [simulatorTab, simulator]]) {
    createTabPanel({ element: panel });
    panel.setAttribute("aria-labelledby", tab.id);
    tab.setAttribute("aria-controls", panel.id);
  }
  tabs.append(overviewTab, simulatorTab);
  section.append(tabs, overview, simulator);
  tabs.addEventListener("change", () => {
    const isSimulator = tabs.activeTabIndex === 1;
    overview.hidden = isSimulator;
    simulator.hidden = !isSimulator;
    if (isSimulator) open();
    else overviewScroll.firstElementChild?.dispatchEvent(new Event("md3-swiss-redraw"));
  });
  return true;
}

export { createSwissSimulator, installEventSwissSimulator };
