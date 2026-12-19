import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { renderProfileDataNode } from "./data-node.js";
function buildProfileTeamSummary(source) {
  const stats = Array.from(source?.querySelectorAll(".profile-team-stats-container .profile-team-stat") || []);
  if (!stats.length) return null;
  const grid = createElement("div", "md3p-team-stat-grid");
  stats.forEach((stat) => {
    const label = sourceText(stat, [".regional-name-full", ".regional-name-short", "b"]);
    const valueSource = stat.querySelector(":scope > .right, :scope > a.right");
    if (!label || !valueSource) return;
    const value = renderProfileDataNode(valueSource, { remaining: 80, images: 4 });
    if (!value) return;
    const card = createElement("div", "md3p-team-stat-card");
    if (/ranking/i.test(label)) card.classList.add("md3p-team-stat-card-ranking");
    card.append(createElement("span", "md3p-team-stat-label", label));
    const valueContainer = createElement("div", "md3p-team-stat-value");
    valueContainer.append(value);
    card.append(valueContainer);
    grid.append(card);
  });
  return grid.childElementCount ? grid : null;
}
export {
  buildProfileTeamSummary
};
