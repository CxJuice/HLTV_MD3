import { isHiddenThemeVariant, safeProfileHref } from "../profile/model.js";
import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { createPillAction } from "../../actions/button.js";
import { bindDocumentSections } from "./sections.js";
import { decorateCommunityProfile } from "./community-profile.js";
function buildGenericColumnContent(source, { className = "", title = "", aside = false } = {}) {
  if (!source) return null;
  const children = Array.from(source.children).filter((child) => !child.classList.contains("hidden") && !isHiddenThemeVariant(child) && !child.matches(".section-spacer,script,style,noscript,iframe"));
  const content = createElement("div", "md3x-content " + className);
  let cursor = 0;
  const appendBatch = () => {
    const grid = createElement("div", "md3x-card-grid");
    const budget = { remaining: aside ? 260 : 520, images: aside ? 8 : 24 };
    let card = null;
    let processed = 0;
    while (cursor < children.length && processed < (aside ? 12 : 18) && budget.remaining > 0) {
      const child = children[cursor++];
      processed += 1;
      const isHeading = child.matches("h1,h2,h3,.standard-headline,.headline,.section-header,.headline-with-action");
      const childTitle = isHeading ? child.textContent.replace(/\s+/g, " ").trim() : "";
      if (/^H1$/.test(child.tagName) && childTitle === title) continue;
      if (isHeading) {
        card = createCard({ tag: "section", className: "md3x-card", label: void 0 });
        const heading = createElement("h2", "md3x-card-heading", childTitle);
        if (heading.textContent) card.append(heading);
        Array.from(child.querySelectorAll("a[href]")).slice(0, 3).forEach((link) => {
          const href = safeProfileHref(link.getAttribute("href"));
          if (href) card.append(dataAnchor(href, "md3x-action", link.textContent.replace(/\s+/g, " ").trim() || "Open"));
        });
        grid.append(card);
        continue;
      }
      // A single analytics block contains both teams, their map tables and form.
      let nodeBudget = budget;
      if (child.matches(".analytics")) nodeBudget = { remaining: 2000, images: 160 };
      if (child.matches(".terms-page")) nodeBudget = { remaining: Number.MAX_SAFE_INTEGER, images: 24, sections: new Map() };
      if (child.matches(".userprofile")) nodeBudget = { remaining: 3600, images: 128, decorate: decorateCommunityProfile };
      const rendered = renderProfileDataNode(child, nodeBudget);
      if (!rendered) continue;
      if (nodeBudget.sections) bindDocumentSections(rendered, nodeBudget.sections);
      if (title) {
        const normalizedTitle = title.replace(/\s+/g, " ").trim();
        const duplicateTitles = Array.from(rendered.querySelectorAll("h1,h2,h3,div,p,span,strong")).filter((node) => node.textContent.replace(/\s+/g, " ").trim() === normalizedTitle && !node.querySelector("a,img,button,input,select,textarea,table"));
        duplicateTitles.filter((node) => !node.closest(".md3x-community-entry") && !duplicateTitles.some((ancestor) => ancestor !== node && ancestor.contains(node))).forEach((node) => node.remove());
      }
      if (!rendered.textContent.replace(/\s+/g, " ").trim() && !rendered.querySelector("a[href],img,table,button,input,select,textarea,iframe,video,canvas,svg,details,form")) continue;
      if (!card) {
        card = createCard({ tag: "section", className: "md3x-card", label: void 0 });
        grid.append(card);
      }
      card.append(rendered);
    }
    if (grid.childElementCount) content.append(grid);
    if (cursor < children.length) {
      const more = createPillAction({ label: "Show more content", className: "md3x-more-button", primary: false, compact: false });
      more.type = "button";
      more.addEventListener("click", () => {
        more.remove();
        appendBatch();
      }, { once: true });
      content.append(more);
    }
  };
  appendBatch();
  return content.childElementCount ? content : null;
}
export {
  buildGenericColumnContent
};
