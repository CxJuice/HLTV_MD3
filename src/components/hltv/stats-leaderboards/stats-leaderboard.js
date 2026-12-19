import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
function buildStatsLeaderboard(source, title) {
  if (!source) return null;
  const section = createElement("section", "md3s-leaderboard");
  section.append(createElement("h2", "md3s-section-title", title));
  const list = createElement("div", "md3s-leader-list");
  Array.from(source.querySelectorAll(":scope > .top-x-box")).forEach((item, index) => {
    const sourceLink = item.querySelector("a.name[href]");
    if (!sourceLink) return;
    const row = dataAnchor(sourceLink.getAttribute("href"), "md3s-leader-row");
    row.append(createElement("span", "md3s-leader-rank", String(index + 1)));
    const image = sourceImage(item, ".playerPicture img, .img");
    if (image) appendDataImage(row, image, "md3s-leader-image", image.alt || "");
    const copy = createElement("span", "md3s-leader-copy");
    const country = sourceImage(item, ".country.flag");
    const nameLine = createElement("span", "md3s-leader-name");
    if (country) appendDataImage(nameLine, country, "md3s-country-flag", "");
    nameLine.append(createElement("strong", "", sourceLink.textContent.trim()));
    copy.append(nameLine);
    const rating = sourceText(item, [".rating .bold"]);
    const maps = sourceText(item, [".average .bold"]);
    copy.append(createElement("span", "md3s-leader-meta", [rating && "Rating " + rating, maps && maps + " maps"].filter(Boolean).join(" · ")));
    row.append(copy);
    list.append(row);
  });
  section.append(list);
  return section;
}
export {
  buildStatsLeaderboard
};
