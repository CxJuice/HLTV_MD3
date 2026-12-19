import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { safeProfileHref } from "./model.js";

function loadoutItem(link) {
  const href = safeProfileHref(link.getAttribute("href"));
  if (!href) return null;
  const card = createElement("div", "md3p-loadout-item");
  const skin = dataAnchor(href, "md3p-loadout-skin");
  const name = sourceText(link, [".skin-title"]) || link.textContent.trim();
  const wear = sourceText(link, [".wear"]);
  appendDataImage(skin, sourceImage(link, ".skin-img", 240), "md3p-loadout-art", "");
  skin.append(createElement("strong", "", [name, wear].filter(Boolean).join(" · ")));
  card.append(skin);
  const wrapper = link.closest(".skins-wrapper");
  const stickers = createElement("div", "md3p-loadout-stickers");
  for (const item of wrapper?.querySelectorAll(":scope > .skin-stickers a[href]") || []) {
    const target = safeProfileHref(item.getAttribute("href"));
    if (!target) continue;
    const sticker = dataAnchor(target, "md3p-loadout-sticker");
    sticker.title = sourceText(item, [".skin-sticker-name"]) || item.querySelector("img")?.alt || "Sticker";
    sticker.setAttribute("aria-label", sticker.title);
    appendDataImage(sticker, sourceImage(item, "img", 72), "md3p-loadout-decal", "");
    if (!sticker.childElementCount) sticker.textContent = sticker.title;
    stickers.append(sticker);
  }
  if (stickers.childElementCount) card.append(stickers);
  const offers = createElement("div", "md3p-loadout-offers");
  for (const item of wrapper?.querySelectorAll(":scope > .skin-bottom a.skin-site-wrapper[href]") || []) {
    const target = safeProfileHref(item.getAttribute("href"));
    if (!target) continue;
    const price = sourceText(item, [".skin-site-price"]);
    const store = new URL(target).hostname;
    const offer = dataAnchor(target, "md3p-loadout-offer", price || store);
    offer.target = "_blank";
    offer.rel = "sponsored noopener";
    offer.setAttribute("aria-label", [store, price].join(" "));
    offer.title = store;
    appendDataImage(offer, sourceImage(item, ".skins-site-logo.day-only, img", 60), "md3p-loadout-store", "");
    offers.append(offer);
  }
  if (offers.childElementCount) card.append(offers);
  return card;
}

function buildPlayerLoadout(source) {
  const section = createElement("section", "md3p-data-card md3p-data-card-wide md3p-loadout");
  section.id = "hltv-md3-player-loadout";
  const title = sourceText(source, [".skins-inventory-header h2"]) || "Inventory";
  section.append(createElement("h3", "md3p-data-heading", title));
  const browse = source.querySelector(".skins-inventory-header a[href]");
  const href = browse && safeProfileHref(browse.getAttribute("href"));
  if (href) section.append(dataAnchor(href, "md3p-loadout-browse", browse.textContent.trim()));
  for (const [selector, label] of [[".skins-slider-section", "Inventory"], [".skins-weapon-column.ct", "CT loadout"], [".skins-weapon-column.t", "T loadout"]]) {
    const grid = createElement("div", "md3p-loadout-grid");
    for (const link of source.querySelectorAll(selector + " a.skin-top[href]")) {
      const item = loadoutItem(link);
      if (item) grid.append(item);
    }
    if (!grid.childElementCount) continue;
    const group = createElement("details", "md3p-loadout-group");
    group.open = label === "Inventory";
    group.append(createElement("summary", "", label + " (" + grid.childElementCount + ")"), grid);
    section.append(group);
  }
  return section.querySelector(".md3p-loadout-group") ? section : null;
}
export { buildPlayerLoadout };
