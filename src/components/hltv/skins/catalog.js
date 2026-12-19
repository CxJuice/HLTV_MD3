import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";

function buildSkinDirectory(source) {
  const directory = createElement("details", "md3s-directory");
  directory.append(createElement("summary", "", "All skins"));
  const nav = createElement("nav", "md3s-directory-groups");
  nav.setAttribute("aria-label", "Skin categories");
  for (const category of source.querySelectorAll(".skins-nav-content > .skins-nav-item")) {
    const title = sourceText(category, [".skins-nav-link"]);
    const group = createElement("div", "md3s-directory-group");
    const links = category.querySelectorAll(".skins-dropdown-link[href]");
    for (const link of links.length ? links : category.querySelectorAll(".skins-nav-link[href]")) {
      const href = safeProfileHref(link.getAttribute("href"));
      if (href) group.append(dataAnchor(href, "md3s-directory-link", link.textContent.trim()));
    }
    if (group.childElementCount) {
      group.prepend(createElement("strong", "", title));
      nav.append(group);
    }
  }
  if (!nav.childElementCount) return null;
  directory.append(nav);
  return directory;
}

function buildSkinPlayers(source) {
  if (!source) return null;
  const section = createElement("section", "md3s-section md3s-players");
  section.append(createElement("h2", "md3s-section-title", sourceText(source, ["h2"]) || "Popular players"));
  const usage = sourceText(source, [".skin-pro-usage"]);
  if (usage) section.append(createElement("p", "", usage));
  const grid = createElement("div", "md3s-player-grid");
  for (const player of source.querySelectorAll(".skin-player-card[href],.pro-with-skin")) {
    const link = player.matches("a") ? player : player.querySelector("a[href]");
    const name = sourceText(player, [".skin-player-card-nick", ".pro-with-skin-name"]);
    if (!link || !name) continue;
    const href = safeProfileHref(link.getAttribute("href"));
    if (!href) continue;
    const card = dataAnchor(href, "md3s-player");
    appendDataImage(card, sourceImage(player, ".skin-player-card-img,.pro-with-skin-img", 100), "md3s-avatar", "");
    const copy = createElement("span", "md3s-player-copy");
    copy.append(createElement("strong", "", name));
    const caption = sourceText(player, [".skin-player-card-team", ".pro-with-skin-last-seen-day"]);
    if (caption) copy.append(createElement("small", "", caption));
    card.append(copy);
    grid.append(card);
  }
  if (!grid.childElementCount) return null;
  section.append(grid);
  return section;
}
export { buildSkinDirectory, buildSkinPlayers };
