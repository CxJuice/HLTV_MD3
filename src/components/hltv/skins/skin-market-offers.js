import { createElement } from "../../foundation/element.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
function buildSkinMarketOffers(sourceOffers) {
  if (!sourceOffers) return null;
  const grid = createElement("div", "md3s-market-offers");
  Array.from(sourceOffers.querySelectorAll(":scope > a.skin-partner[href]")).forEach((sourceOffer) => {
    const href = safeProfileHref(sourceOffer.getAttribute("href"));
    if (!href) return;
    const card = dataAnchor(href, "md3s-market-card");
    const logoFrame = createElement("span", "md3s-market-logo");
    const logoSource = sourceOffer.querySelector("img.skins-site-logo.day-only, img.skins-site-logo:not(.night-only)");
    const logo = logoSource ? sourceImage(logoSource, null, 240) : null;
    if (logo) appendDataImage(logoFrame, logo, "md3s-market-logo-image", sourceText(sourceOffer, [".skins-site-logo"]) || "", "lazy");
    card.append(logoFrame);
    const price = sourceText(sourceOffer, [".partner-price-from-wrapper"]);
    const action = sourceText(sourceOffer, [".partner-price-btn"]) || "View offer";
    const copy = createElement("span", "md3s-market-copy");
    if (price) copy.append(createElement("span", "md3s-market-price", price));
    copy.append(createElement("span", "md3s-market-action", action));
    card.append(copy);
    grid.append(card);
  });
  return grid.childElementCount ? grid : null;
}
export {
  buildSkinMarketOffers
};

// Use the same source fields when rendering offers and observing changes.
export function marketSignature(offers) {
  return Array.from(offers.querySelectorAll("a[href]"), link =>
    link.getAttribute("href") + ":" + link.textContent.replace(/\s+/g, " ").trim()
  ).join("|");
}
