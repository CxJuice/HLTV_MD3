import { createMaterialListItem } from "../../collections/list-item.js";
import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { createMaterialList } from "../../collections/list.js";

export function buildPlacements(source) {
  const placements = source.querySelector(".placements-holder .placements");
  if (!placements) return null;
  const section = createCard({ className: "md3ed-card" });
  section.append(createElement("h2", "md3ed-card-title", "Prize distribution"));
  const rows = createMaterialList({ className: "md3ed-placements", label: "Prize distribution" });
  Array.from(placements.querySelectorAll(":scope > .col:not(.no-height)")).forEach((item) => {
    const teamLink = item.querySelector('a[href*="/team/"]');
    const teamName = teamLink?.textContent.replace(/\s+/g, " ").trim() || teamLink?.querySelector("img")?.alt || "";
    const placement = item.querySelector(".placement") || item;
    const rankNode = Array.from(placement.children).find(
      (child) => !child.matches(".team, .team-logo, .prize") && child.textContent.trim()
    );
    const rank = rankNode?.textContent.replace(/\s+/g, " ").trim() || sourceText(item, [".place", ".rank", ".placement-rank"]) || item.textContent.match(/\b(?:\d+(?:st|nd|rd|th)|\d+-\d+(?:st|nd|rd|th)?)\b/)?.[0] || "";
    const prizeNodes = Array.from(item.querySelectorAll(".placement > .prize, .prize-money, .placement-prize"));
    const prizeNode = prizeNodes.find(
      (node) => !node.classList.contains("club-share") && !node.classList.contains("spot-prizes") && node.textContent.trim()
    );
    const reward = prizeNode?.textContent.replace(/\s+/g, " ").trim() || "";
    const clubShare = prizeNodes.find((node) => node.classList.contains("club-share"))?.textContent.replace(/^\s*\+?\s*Club share\s*:?\s*/i, "").replace(/\s+/g, " ").trim() || "";
    const spot = prizeNodes.find((node) => node.classList.contains("spot-prizes"))?.textContent.replace(/\s+/g, " ").trim() || "";
    const team = createElement("span", "md3ed-placement-team");
    const flag = sourceImage(item, ".flag", 28);
    if (teamName && flag) appendDataImage(team, flag, "md3ed-flag", "");
    team.append(createElement("span", "", teamName || "TBD"));
    const rewardContent = createElement("span", "md3ed-placement-reward");
    rewardContent.append(createElement("strong", "md3ed-placement-prize", reward || spot || "—"));
    if (clubShare) rewardContent.append(createElement("span", "md3ed-placement-club-share", `Club share ${clubShare}`));
    if (reward && spot && reward !== spot) rewardContent.append(createElement("span", "md3ed-placement-spot", spot));
    const row = createMaterialListItem({
      className: "md3ed-placement",
      href: teamLink?.getAttribute("href"),
      start: createElement("span", "md3ed-placement-rank", rank || "—"),
      headline: team,
      end: rewardContent,
    });
    const amount = /[\p{Sc}]/u.test(reward) ? Number.parseFloat(reward.replace(/[^\d.]/g, "")) : 0;
    row.dataset.prize = String(Number.isFinite(amount) ? amount : 0);
    rows.append(row);
  });
  if (rows.childElementCount) {
    const maxPrize = Math.max(1, ...Array.from(rows.children, (row) => Number(row.dataset.prize)));
    rows.querySelectorAll(".md3ed-placement").forEach((row) => row.style.setProperty("--md3ed-prize-width", `${Number(row.dataset.prize) / maxPrize * 100}%`));
    section.append(rows);
    return section;
  }
  return null;
}
