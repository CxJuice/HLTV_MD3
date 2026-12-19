import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";

import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
function renderMajorEventFlow(source) {
  const wrap = source?.querySelector(".vrs-overview-wrap");
  if (!wrap) return null;
  const flow = createElement("div", "md3-major-event-flow");
  const sourceControls = wrap.querySelector(".vrs-overview-full-collapse");
  if (sourceControls) {
    const controls = createElement("div", "md3-major-event-controls");
    Array.from(sourceControls.querySelectorAll("button")).forEach((sourceButton) => {
      const button = createNativeButton({ className: "md3p-data-button md3-major-selector", label: sourceButton.textContent.replace(/\s+/g, " ").trim() });
      button.type = "button";
      if (sourceButton.classList.contains("show-predicted")) {
        button.setAttribute("aria-pressed", sourceButton.classList.contains("show-predicted-enabled") ? "true" : "false");
        button.setAttribute("role", "button");
        button.addEventListener("click", () => {
          const showPredicted = button.getAttribute("aria-pressed") !== "true";
          button.setAttribute("aria-pressed", String(showPredicted));
          flow.classList.toggle("hide-predictions", !showPredicted);
        });
      } else if (sourceButton.classList.contains("vrs-overview-hide")) {
        button.addEventListener("click", () => {
          flow.querySelectorAll(".md3-major-event-stage").forEach((stage) => stage.classList.add("is-collapsed"));
        });
      } else if (sourceButton.classList.contains("vrs-overview-show")) {
        button.addEventListener("click", () => {
          flow.querySelectorAll(".md3-major-event-stage").forEach((stage) => stage.classList.remove("is-collapsed"));
        });
      }
      controls.append(button);
    });
    if (controls.childElementCount) flow.append(controls);
  }
  const stages = Array.from(wrap.querySelectorAll(".vrs-stage"));
  stages.forEach((sourceStage) => {
    const name = sourceText(sourceStage, [".vrs-stage-name", ".vrs-playoffs-header"]);
    if (!name) return;
    const stage = createElement("section", "md3-major-event-stage");
    const spots = Array.from(sourceStage.querySelectorAll(":scope > .vrs-stage-spots-container > .vrs-stage-spot")).filter((spot) => !spot.classList.contains("hidden") && !spot.classList.contains("vrs-stage-overlay"));
    const populated = spots.filter((spot) => !spot.querySelector(".spot-placeholder"));
    const count = createElement("span", "md3-major-event-stage-count", `${populated.length || spots.length} ${populated.length === 1 ? "team" : "teams"}`);
    const heading = createElement("header", "md3-major-event-stage-header");
    heading.append(createElement("h3", "", name), count);
    stage.append(heading);
    const teamGrid = createElement("div", "md3-major-event-teams");
    spots.forEach((spot) => {
      const sourceName = sourceText(spot, [".vrs-spot-name"]) || "Stage qualifier";
      const isPlaceholder = Boolean(spot.querySelector(".spot-placeholder"));
      const teamName = isPlaceholder ? `${sourceName} qualifier` : sourceName;
      const href = isPlaceholder ? "" : safeProfileHref(spot.getAttribute("href"));
      const team = href ? dataAnchor(href, "md3-major-event-team", "") : createElement("div", "md3-major-event-team");
      if (spot.classList.contains("vrs-predicted") && !isPlaceholder) team.classList.add("is-predicted");
      const imageData = isPlaceholder ? null : sourceImage(spot, "img", 50);
      if (imageData) appendDataImage(team, imageData, "md3-major-event-team-logo", teamName);
      team.append(createElement("span", "md3-major-event-team-name", teamName));
      if (isPlaceholder) team.append(createElement("span", "md3-major-event-placeholder-mark", "TBD"));
      else if (spot.classList.contains("vrs-predicted")) team.append(createElement("span", "md3-major-event-predicted", "Predicted"));
      teamGrid.append(team);
    });
    stage.append(teamGrid);
    flow.append(stage);
  });
  return flow.childElementCount ? flow : null;
}
export {
  renderMajorEventFlow
};
