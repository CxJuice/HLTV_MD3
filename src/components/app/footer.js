import { createNativeButton } from "../actions/native-button.js";
import { createElement } from "../foundation/element.js";
import { buildFooterPromo } from "./footer-promo.js";
import { renderProfileDataNode } from "../hltv/profile/data-node.js";

import css0 from "../../styles/components/footer/installFooterStyles.css";
import { installUserscriptStyle } from "../../core/styles.js";
import { applyFooterVisibility, readFooterVisibility } from "../../core/footer-settings.js";
function rebuildFooter() {
  // Import existing manager preferences even on pages without a footer.
  const visibility = readFooterVisibility();
  const footer = document.querySelector("footer.footer") || Array.from(document.querySelectorAll("footer")).find((element) => !element.closest('[data-hltv-md3-ui="true"]'));
  if (!footer || footer.querySelector("#hltv-md3-footer-root")) return;
  const root = createElement("div", "md3f-root");
  root.id = "hltv-md3-footer-root";
  const promos = footer.querySelector(".footer-content .g-grid");
  if (promos) {
    const grid = createElement("div", "md3f-promos");
    Array.from(promos.children).slice(0, 4).forEach((item) => {
      const card = buildFooterPromo(item);
      if (card) grid.append(card);
    });
    if (grid.childElementCount) root.append(grid);
  }
  const navigation = footer.querySelector(".footerlinks");
  if (navigation) {
    const links = createElement("nav", "md3f-links");
    links.dataset.footerModule = "links";
    links.setAttribute("aria-label", "Footer links");
    Array.from(navigation.querySelectorAll("a[href]")).slice(0, 32).forEach((item) => {
      const rendered = renderProfileDataNode(item, { remaining: 20, images: 2 });
      if (rendered) links.append(rendered);
    });
    if (links.childElementCount) root.append(links);
  }
  const extra = footer.querySelector(".part-of-bc-footer, .widthControl:not(.footer-content):not(.footerlinks):not(.update-privacy-preferences)");
  const bettingNotice = extra?.querySelector(".footer-responsible-container, .gamcare-logo, .gambleaware-logo");
  if (!bettingNotice && (extra?.textContent.trim() || extra?.querySelector("img,a"))) {
    const card = createElement("div", "md3f-responsibility");
    const rendered = renderProfileDataNode(extra, { remaining: 80, images: 6 });
    if (rendered) card.append(rendered);
    root.append(card);
  }
  const privacy = footer.querySelector(".update-privacy-preferences");
  if (privacy) {
    const button = createNativeButton({ className: "md3f-privacy", label: privacy.textContent.replace(/\s+/g, " ").trim() || "Update privacy preferences" });
    button.type = "button";
    button.addEventListener("click", () => privacy.click());
    root.append(button);
  }
  if (!root.childElementCount && !bettingNotice) return;
  applyFooterVisibility(root, visibility);
  installFooterStyles();
  footer.classList.add("md3f-mounted");
  footer.append(root);
}
function installFooterStyles() {
  if (document.getElementById("hltv-md3-footer-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-footer-styles";
  style.textContent = css0;
  installUserscriptStyle(style);
}
export {
  installFooterStyles,
  rebuildFooter
};
