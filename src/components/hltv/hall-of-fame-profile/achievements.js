import { createElement } from "../../foundation/element.js";
import { createNativeButton } from "../../actions/native-button.js";
import { buildProfileAchievementCards } from "../profile/achievement-cards.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendFact } from "./fact.js";

export function appendAchievements(container, source) {
  const choices = createElement("div", "md3hfp-achievement-options");
  choices.setAttribute("role", "group");
  choices.setAttribute("aria-label", "Achievement category");
  const views = [];
  for (const table of source.querySelectorAll("#achievements .achievement-table")) {
    const cards = buildProfileAchievementCards(table);
    if (!cards) continue;
    const category = table.closest("#majorAchievement,#lanAchievement");
    const role = table.closest(".hof-coach-achievements") ? "Coach" : "Player";
    const format = category?.id === "majorAchievement" ? "Major" : "LAN";
    const label = role === "Coach" ? "Coach · " + format : format;
    const view = createElement("div", "md3hfp-achievement-view");
    view.id = "md3hfp-results-" + views.length;
    const facts = createElement("div", "md3hfp-facts");
    for (const stat of category?.querySelectorAll(".highlighted-stat") || []) {
      appendFact(facts, sourceText(stat, [".description"]), sourceText(stat, [".stat"]));
    }
    view.append(facts, cards);
    const button = createNativeButton({className: "md3hfp-category"});
    button.textContent = label;
    button.setAttribute("aria-controls", view.id);
    const select = () => {
      for (const item of views) {
        item.view.hidden = item.view !== view;
        item.button.setAttribute("aria-pressed", String(item.view === view));
      }
    };
    button.addEventListener("click", select);
    choices.append(button);
    views.push({ button, view, select });
  }
  if (!views.length) return false;
  views[0].select();
  container.append(choices, ...views.map(item => item.view));
  return true;
}

export function appendAwards(container, source) {
  for (const group of source.querySelectorAll(".hof-trophy-section")) {
    const links = createElement("div", "md3hfp-award-list");
    for (const item of group.querySelectorAll("a.hofTrophy[href]")) {
      const href = safeProfileHref(item.getAttribute("href"));
      if (!href) continue;
      const image = sourceImage(item, "img", 50);
      const label = item.querySelector("[title]")?.title || image?.alt || item.textContent.trim() || "Award";
      const link = dataAnchor(href, "md3hfp-award");
      if (image) appendDataImage(link, image, "md3hfp-award-art", "");
      link.append(createElement("span", "", label));
      links.append(link);
    }
    if (!links.childElementCount) continue;
    const heading = sourceText(group, [".standard-headline"]);
    if (heading && heading !== "Trophies") container.append(createElement("h3", "md3hfp-award-heading", heading));
    container.append(links);
  }
}
