import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { createPillAction } from "../../actions/button.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "./model.js";
import { nextComponentId } from "../../foundation/id.js";

function buildStickerGrid(source) {
  const grid = createElement("div", "md3p-sticker-grid md3p-team-sticker-grid");
  source.querySelectorAll("a.sticker-container[href]").forEach((sticker) => {
    const href = safeProfileHref(sticker.getAttribute("href"));
    if (!href) return;
    const link = dataAnchor(href, "md3p-team-sticker-item");
    appendDataImage(link, sourceImage(sticker), "md3p-sticker-image");
    link.append(createElement("strong", "", sticker.querySelector(".sticker-version")?.textContent.trim() || "Sticker"));
    const event = sticker.querySelector(".sticker-event")?.textContent.trim();
    if (event) link.append(createElement("span", "md3p-sticker-event", event));
    const price = sticker.querySelector(".price-blob > .price:not(.steam-token-price),.sticker-price > .price")?.textContent.trim();
    if (price) link.append(createElement("span", "md3p-sticker-price", price));
    grid.append(link);
  });
  return grid;
}

function buildProfileStickers(source, renderGrid = buildStickerGrid) {
  const card = createCard({ className: "md3p-data-card md3p-data-card-wide md3p-team-sticker-card" });
  const toolbar = createElement("div", "md3p-team-info-toolbar md3p-team-sticker-toolbar");
  const heading = source.querySelector(".major-stickers-header > h2,:scope > h2");
  const title = createElement("h3", "md3p-data-heading md3p-team-sticker-title", heading?.textContent.trim() || "Stickers");
  toolbar.append(title);
  const visibleGrids = Array.from(source.querySelectorAll(".stickers-wrap")).filter(grid =>
    !grid.closest(".popup-component-wrapper") && !grid.matches("[hidden],.hidden")
  );
  const historySources = Array.from(source.querySelectorAll(".popup-component-content .major-stickers")).filter((group) => group.querySelector(".stickers-wrap"));
  const current = visibleGrids.map(renderGrid);
  card.append(...current);
  if (historySources.length) {
    const history = createElement("div", "md3p-team-sticker-history");
    history.id = nextComponentId("hltv-md3-sticker-history");
    history.hidden = true;
    const toggle = createPillAction({ label: "All Stickers", className: "md3p-team-sticker-action" });
    toggle.setAttribute("aria-controls", history.id);
    toggle.setAttribute("aria-expanded", "false");
    let currentTitle;
    toggle.addEventListener("click", () => {
      currentTitle ??= title.textContent;
      if (!history.childElementCount) historySources.forEach((group) => {
        const section = createElement("section", "md3p-team-sticker-season");
        section.append(createElement("h4", "md3p-data-heading", group.querySelector("h2,h3")?.textContent.trim() || "Stickers"), renderGrid(group));
        history.append(section);
      });
      history.hidden = !history.hidden;
      title.textContent = history.hidden ? currentTitle : "All Stickers";
      const description = toolbar.querySelector(".md3p-player-sticker-description");
      if (description) description.hidden = !history.hidden;
      toggle.textContent = history.hidden ? "All Stickers" : "Hide older stickers";
      toggle.setAttribute("aria-expanded", String(!history.hidden));
      current.forEach(grid => { grid.hidden = !history.hidden; });
    });
    toolbar.append(toggle);
    card.append(history);
  }
  card.prepend(toolbar);
  return card;
}
export { buildProfileStickers };
