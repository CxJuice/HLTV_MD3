import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { buildProfileTrophyTimeline } from "./trophy-timeline.js";
import { renderProfileDataNode } from "./data-node.js";
function buildProfileSpotlight(source) {
  const spotlight = createElement("div", "md3p-spotlight-list");
  const spotlightItems = source.matches(".teamProfile") ? [
    [":scope > .trophySection", "Trophy timeline"],
    [":scope > .brainbriefing", "Team briefing"]
  ] : [
    [":scope > .trophySection", "Trophy timeline"],
    [":scope > .brainbriefing", "Team briefing"]
  ];
  spotlightItems.forEach(([selector, title]) => {
    const dataSource = source.querySelector(selector);
    if (!dataSource || !dataSource.textContent.trim() && !dataSource.querySelector("img,a")) return;
    const card = createCard({ tag: "section", className: "md3p-spotlight-card", label: void 0 });
    card.classList.add(title === "Trophy timeline" ? "md3p-trophy-spotlight" : "md3p-team-briefing-card");
    card.append(createElement("h2", "md3p-data-heading", title));
    const rendered = title === "Trophy timeline" ? buildProfileTrophyTimeline(dataSource) : renderProfileDataNode(dataSource, { remaining: 360, images: 16 });
    if (rendered) {
      const hasUsefulContent = Boolean(
        rendered.textContent?.replace(/\s+/g, " ").trim() || rendered.matches?.("img,svg,canvas,iframe,video,audio,button,input,select,textarea") || rendered.querySelector?.("img,svg,canvas,iframe,video,audio,button,input,select,textarea")
      );
      if (hasUsefulContent) card.append(rendered);
    }
    if (card.childElementCount > 1) spotlight.append(card);
  });
  return spotlight;
}
export {
  buildProfileSpotlight
};
