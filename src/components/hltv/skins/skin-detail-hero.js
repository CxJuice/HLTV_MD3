import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { renderProfileDataNode } from "../profile/data-node.js";
function buildSkinDetailHero(source, title) {
  const header = source?.querySelector(".skin-header");
  if (!header) return null;
  const hero = createElement("section", "md3s-hero md3s-product-hero");
  const media = createElement("div", "md3s-product-media");
  const imageSource = header.querySelector(".skin-icon-wrapper:not(.hidden) img.skin-header-img");
  const image = imageSource ? sourceImage(imageSource, null, 480) : null;
  if (image) appendDataImage(media, image, "md3s-product-image", title, "eager");
  const overview = createElement("div", "md3s-product-overview");
  const breadcrumbSource = header.querySelector(".skin-header-right-top-left .breadcrumbs");
  if (breadcrumbSource) {
    const breadcrumbs = createElement("nav", "md3s-product-breadcrumbs");
    breadcrumbs.setAttribute("aria-label", "Breadcrumb");
    const renderedBreadcrumbs = renderProfileDataNode(breadcrumbSource, { remaining: 40, images: 0, backgroundChecks: 8 });
    if (renderedBreadcrumbs) breadcrumbs.append(renderedBreadcrumbs);
    if (breadcrumbs.childElementCount) overview.append(breadcrumbs);
  }
  overview.append(createElement("h1", "md3s-title md3s-product-title", title));
  const summary = createElement("div", "md3s-product-summary");
  const rating = sourceText(header, [".star-avg-rating-value"]);
  const extraPlayers = sourceText(header, [".skin-header-right-top-right"]);
  if (rating) summary.append(createElement("span", "md3s-product-chip md3s-product-rating", rating + " avg"));
  if (extraPlayers) summary.append(createElement("span", "md3s-product-chip", extraPlayers + " additional pro players"));
  overview.append(summary);
  hero.append(media, overview);
  return hero;
}
export {
  buildSkinDetailHero
};
