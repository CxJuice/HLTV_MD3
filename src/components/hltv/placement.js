import { createElement } from "../foundation/element.js";

const podium = [
  ["1st", "gold"],
  ["2nd", "silver"],
  ["3rd", "bronze"]
];

// Only format individual placements. Counts, years and shared ranges stay literal.
export function placementLabel(rank) {
  const label = String(rank).trim();
  const match = /^#?([123])(?:st|nd|rd)?$/i.exec(label);
  if (!match) return createElement("span", "", label);
  const [ordinal, medal] = podium[Number(match[1]) - 1];
  const chip = createElement("span", "md3-placement md3p-medal", ordinal);
  chip.dataset.medal = medal;
  return chip;
}
