import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
function renderMajorWinnerGrid(source) {
  const items = Array.from(source?.querySelectorAll(".carouselInner > .carouselItem") || []);
  if (!items.length) return null;
  const grid = createElement("div", "md3-major-winner-grid");
  items.forEach((sourceItem) => {
    const winner = createElement("article", "md3-major-winner");
    const imageData = sourceImage(sourceItem, ".carouselItemImg", 600);
    if (imageData) {
      const media = createElement("div", "md3-major-winner-media");
      appendDataImage(media, imageData, "md3-major-winner-image", imageData.alt || "Major winner");
      winner.append(media);
    }
    const team = sourceText(sourceItem, [".carouselDate"]);
    if (team) winner.append(createElement("p", "md3-major-winner-team", team));
    const eventName = sourceText(sourceItem, [".carouselEvent"]);
    if (eventName) winner.append(createElement("h3", "md3-major-winner-event", eventName));
    const description = sourceText(sourceItem, [".carouselText"]);
    if (description) winner.append(createElement("p", "md3-major-winner-description", description));
    const sourceLink = sourceItem.querySelector(".carouselLink[href]");
    const href = sourceLink ? safeProfileHref(sourceLink.getAttribute("href")) : "";
    if (href) winner.append(dataAnchor(href, "md3-major-winner-action", "Event details"));
    grid.append(winner);
  });
  return grid.childElementCount ? grid : null;
}
export {
  renderMajorWinnerGrid
};
