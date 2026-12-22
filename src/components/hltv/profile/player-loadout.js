import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { safeProfileHref } from "./model.js";
import { skinLabel } from "./skin-label.js";

const wearNames = new Map([
  ["FN", "Factory New"], ["MW", "Minimal Wear"], ["FT", "Field-Tested"],
  ["WW", "Well-Worn"], ["BS", "Battle-Scarred"]
]);

function loadoutHref(link) {
  const href = safeProfileHref(link.getAttribute("href"));
  if (!href) return "";
  const url = new URL(href);
  return url.origin === window.location.origin && /^\/(?:skins|sticker)(?:\/|$)/.test(url.pathname) ? href : "";
}

function loadoutItem(link) {
  const href = loadoutHref(link);
  const card = createElement("div", "md3p-loadout-item");
  const skin = href ? dataAnchor(href, "md3p-loadout-skin") : createElement("div", "md3p-loadout-skin");
  const wrapper = link.closest(".skins-wrapper");
  const rarity = Array.from(wrapper?.classList || []).find(name => name.startsWith("rarity-"));
  if (rarity) card.dataset.rarity = rarity.slice(7);
  const { weapon, finish } = skinLabel(href ? new URL(href).pathname : "",
    sourceText(link, [".skin-title"]), sourceText(link, [".skin-phase"]));
  const art = createElement("div", "md3p-loadout-preview");
  const picture = sourceImage(link, ".skin-img", 280);
  appendDataImage(art, picture, "md3p-loadout-art", "");
  const tags = createElement("div", "md3p-loadout-tags");
  const special = sourceText(link, [".tags-container .tag-st", ".tags-container .tag-souvenir"]);
  if (special) tags.append(createElement("span", "md3p-loadout-special", special === "SV" ? "Souvenir" : special === "ST" ? "StatTrak™" : special));
  const wear = sourceText(link, [".wear"]);
  if (wear) tags.append(createElement("span", "md3p-loadout-wear", wearNames.get(wear) || wear));
  const copy = createElement("div", "md3p-loadout-copy");
  copy.translate = false;
  if (weapon) copy.append(createElement("span", "md3p-loadout-weapon", weapon));
  copy.append(createElement("strong", "md3p-loadout-name", finish || picture?.alt || link.title || "Skin"));
  skin.append(art, copy, tags);
  card.append(skin);
  const stickers = createElement("div", "md3p-loadout-stickers");
  for (const item of wrapper?.querySelectorAll(":scope > .skin-stickers a[href]") || []) {
    const target = loadoutHref(item);
    const sticker = target ? dataAnchor(target, "md3p-loadout-sticker") : createElement("span", "md3p-loadout-sticker");
    sticker.title = sourceText(item, [".skin-sticker-name"]) || item.querySelector("img")?.alt || "Sticker";
    sticker.setAttribute("aria-label", sticker.title);
    appendDataImage(sticker, sourceImage(item, "img", 72), "md3p-loadout-decal", "");
    if (!sticker.childElementCount) sticker.textContent = sticker.title;
    stickers.append(sticker);
  }
  if (stickers.childElementCount) card.append(stickers);
  return card;
}

function buildPlayerLoadout(source) {
  const section = createElement("section", "md3p-data-card md3p-data-card-wide md3p-loadout");
  section.id = "hltv-md3-player-loadout";
  const title = sourceText(source, [".skins-inventory-header h2"]) || "Inventory";
  const header = createElement("header", "md3p-loadout-header");
  header.append(createElement("h3", "md3p-data-heading", title));
  const browse = source.querySelector(".skins-inventory-header a[href]");
  const href = browse && loadoutHref(browse);
  if (href) header.append(dataAnchor(href, "md3p-loadout-browse", browse.textContent.trim()));
  section.append(header);
  for (const [selector, label] of [[".skins-slider-section", "Inventory"], [".skins-weapon-column.ct", "CT loadout"], [".skins-weapon-column.t", "T loadout"]]) {
    const grid = createElement("div", "md3p-loadout-grid");
    for (const link of source.querySelectorAll(selector + " a.skin-top[href]")) {
      grid.append(loadoutItem(link));
    }
    if (!grid.childElementCount) continue;
    const group = createElement("details", "md3p-loadout-group");
    group.open = !section.querySelector(".md3p-loadout-group");
    const summary = createElement("summary");
    summary.append(createElement("span", "", label), createElement("span", "md3p-loadout-count", String(grid.childElementCount)));
    group.append(summary, grid);
    section.append(group);
  }
  return section.querySelector(".md3p-loadout-group") ? section : null;
}
export { buildPlayerLoadout };
