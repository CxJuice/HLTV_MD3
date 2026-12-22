import { createElement } from "../../foundation/element.js";
import { createChipSet, createFilterChip } from "../../selection/chips.js";
import { appendDataImage } from "../../media/image.js";
import { sourceText } from "../../../data/source.js";

export function createSwissChoice({ name, image, source, selected, disabled, label, focusKey }) {
  const choice = createFilterChip({ className: "md3ed-sim-team", label: name, selected, disabled: disabled || name === "TBD", ariaLabel: label });
  choice.dataset.team = name;
  choice.dataset.swissFocus = focusKey;
  choice.title = name;
  if (selected) choice.setAttribute("selected", "");
  const logo = name !== "TBD" && appendDataImage(choice, image, "md3ed-flow-logo", "");
  if (logo) logo.slot = "icon";
  choice.addEventListener("click", () => source.click());
  return choice;
}

export function buildSwissPlayoffView(source, imageOf, nameOf) {
  const chart = createElement("div", "md3ed-sim-playoffs");
  let selected = 0;
  source.querySelectorAll(".slotted-bracket-tier .round").forEach((roundSource, roundIndex) => {
    const title = sourceText(roundSource, [":scope > .round-header"]) || `Round ${roundIndex + 1}`;
    const column = createElement("section", "md3ed-swiss-round md3ed-sim-playoff-round");
    column.append(createElement("h3", "md3ed-swiss-round-title", title));
    roundSource.querySelectorAll(":scope > .slots > .slot-wrapper").forEach((slot, matchIndex) => {
      const match = createChipSet({ className: "md3ed-sim-match", ariaLabel: `${title}, match ${matchIndex + 1}` });
      const teams = [...slot.querySelectorAll(".match > .team")];
      const disabled = slot.classList.contains("teams-undecided") || teams.some((team) => team.classList.contains("team-tbd"));
      teams.forEach((team, index) => {
        const name = team.classList.contains("team-tbd") ? "TBD" : nameOf(team);
        const predicted = team.classList.contains("predicted-winner");
        const winner = predicted || team.classList.contains("winner");
        if (winner) selected += 1;
        match.append(createSwissChoice({
          name, image: imageOf(team, name), source: team, selected: winner, disabled,
          label: `Select ${name} as winner, ${title}, match ${matchIndex + 1}`,
          focusKey: `playoff-${roundIndex}-${matchIndex}-${index}`,
        }));
      });
      if (match.childElementCount) column.append(match);
    });
    chart.append(column);
  });
  chart.style.setProperty("--md3ed-playoff-round-count", String(Math.max(1, chart.childElementCount)));
  return { chart, selected };
}
