import { createElement } from "../../foundation/element.js";
import { safeProfileHref } from "./model.js";
import { sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
function buildProfileTrophyTimeline(source) {
  const grid = createElement("div", "md3p-trophy-grid");
  grid.tabIndex = 0;
  grid.setAttribute("role", "region");
  grid.setAttribute("aria-label", "Trophies — scroll horizontally for earlier awards");
  grid.addEventListener("keydown", (event) => {
    if (event.target !== grid || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const max = grid.scrollWidth - grid.clientWidth;
    let position;
    if (event.key === "Home") position = 0;
    else if (event.key === "End") position = max;
    else if (event.key === "ArrowLeft") position = grid.scrollLeft - 60;
    else if (event.key === "ArrowRight") position = grid.scrollLeft + 60;
    else return;
    if (max <= 0) return;
    event.preventDefault();
    grid.scrollLeft = Math.max(0, Math.min(max, position));
  });
  Array.from(source?.querySelectorAll(".trophy") || []).forEach((sourceTrophy) => {
    const sourceHref = sourceTrophy.getAttribute("href");
    const href = sourceHref ? safeProfileHref(sourceHref) : "";
    const image = sourceImage(sourceTrophy, "img:not(.night-only)", 72) || sourceImage(sourceTrophy, "img", 72);
    const title = sourceTrophy.querySelector(".trophyDescription")?.getAttribute("title") || sourceTrophy.querySelector("img[title]")?.getAttribute("title") || image?.alt || "Tournament trophy";
    if (!image) return;
    const card = href ? dataAnchor(href, "md3p-trophy-card") : createElement("div", "md3p-trophy-card md3p-trophy-award");
    if (!href) card.setAttribute("role", "img");
    const coach = Boolean(sourceTrophy.querySelector(".coach-winner-trophy"));
    const major = Boolean(sourceTrophy.querySelector(".majorTrophy"));
    const award = sourceTrophy.querySelector(".award-year,.mvp-count,.faceit-count")?.textContent.trim();
    const details = [coach ? "Coach win" : "", major ? "Major winner" : "", award || ""].filter(Boolean);
    card.title = [title, ...details].join(" · ");
    card.setAttribute("aria-label", card.title);
    const art = createElement("span", "md3p-trophy-art");
    appendDataImage(art, image, "md3p-trophy-image", "");
    const badge = coach ? "C" : major ? "★" : award;
    if (badge) {
      const marker = createElement("span", "md3p-trophy-badge" + (major ? " is-major" : ""), badge);
      marker.setAttribute("aria-hidden", "true");
      art.append(marker);
    }
    const copy = createElement("span", "md3p-trophy-copy");
    copy.append(createElement("strong", "md3p-trophy-title", title));
    if (coach) copy.append(createElement("span", "md3p-trophy-role", "Coach win"));
    card.append(art, copy);
    grid.append(card);
  });
  return grid;
}
export {
  buildProfileTrophyTimeline
};
