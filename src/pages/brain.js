import {createListItem} from "../components/collections/list-item.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { installBrainStyles } from "../components/hltv/brain/styles.js";
import { createElement } from "../components/foundation/element.js";
import { createCard } from "../components/containment/card.js";
import { sourceText } from "../data/source.js";
import { createList } from "../components/collections/list.js";

import { safeProfileHref } from "../components/hltv/profile/model.js";
import { dataAnchor } from "../components/navigation/link.js";
import { buildGenericColumnContent } from "../components/hltv/generic/column-content.js";
function rebuildBrainPage() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .braininvite") || document.querySelector(".braininvite");
  const cardSource = source?.querySelector(".braininvite-card");
  if (!columns || !source || !cardSource || document.getElementById("hltv-md3-ai-root")) return;
  installBrainStyles();
  const root = createElement("main", "md3ai-root");
  root.id = "hltv-md3-ai-root";
  root.dataset.hltvMd3Route = "/ai";
  root.setAttribute("aria-label", "HLTV Brain");
  const layout = createElement("div", "md3ai-main");
  const hero = createCard({ tag: "section", className: "md3ai-card md3ai-hero", label: void 0 });
  const eyebrow = sourceText(cardSource, [".braininvite-eyebrow"]) || "Ask HLTV";
  const title = sourceText(cardSource, [".braininvite-title"]) || "HLTV Brain";
  const lede = sourceText(cardSource, [".braininvite-lede"]);
  hero.append(createElement("span", "md3ai-eyebrow", eyebrow), createElement("h1", "md3ai-title", title));
  if (lede) hero.append(createElement("p", "md3ai-lede", lede));
  const perkSources = Array.from(cardSource.querySelectorAll(".braininvite-perk"));
  if (perkSources.length) {
    const perks = createList({ tag: "ul", className: "md3ai-benefits" });
    perkSources.forEach((perk, index) => {
      const item = createListItem({className:"md3ai-benefit",label:undefined});
      const copySource = perk.querySelector(".braininvite-perk-text");
      item.append(createElement("span", "md3ai-benefit-index", String(index + 1)));
      item.append(createElement("strong", "md3ai-benefit-title", sourceText(perk, ["strong"]) || "HLTV Brain"));
      if (copySource) item.append(createElement("span", "md3ai-benefit-copy", copySource.textContent.trim()));
      perks.append(item);
    });
    hero.append(perks);
  }
  const actionSource = cardSource.querySelector(".braininvite-action");
  if (actionSource) {
    const action = createElement("div", "md3ai-action");
    const greeting = sourceText(actionSource, [".braininvite-greeting"]);
    if (greeting) action.append(createElement("p", "md3ai-greeting", greeting));
    const loginSource = actionSource.querySelector(".braininvite-cta.navsignin");
    if (loginSource) {
      const login = createNativeButton({ className: "md3ai-login", label: loginSource.textContent.trim() || "Log in" });
      login.type = "button";
      login.addEventListener("click", () => {
        const target = new URL("/ai", window.location.origin);
        target.searchParams.set("hltv-md3-source", "1");
        target.hash = "md3-open-login";
        window.location.assign(target.href);
      });
      action.append(login);
    }
    const fineprintSource = actionSource.querySelector(".braininvite-fineprint");
    if (fineprintSource) {
      const fineprint = createElement("p", "md3ai-fineprint");
      for (const node of fineprintSource.childNodes) {
        const href = node.matches?.("[data-show-signup-dialog]") ? "/signup"
          : node.matches?.("a[href]") ? safeProfileHref(node.getAttribute("href")) : "";
        fineprint.append(href ? dataAnchor(href, "", node.textContent.trim()) : document.createTextNode(node.textContent));
      }
      action.append(fineprint);
    }
    hero.append(action);
  }
  layout.append(hero);
  const asideSources = Array.from(columns.children).filter((child) => child !== columns.querySelector(":scope > .contentCol") && child.matches(".leftCol,.rightCol") && child.textContent.replace(/\s+/g, " ").trim().length > 12);
  const aside = createElement("aside", "md3ai-aside");
  aside.setAttribute("aria-label", "More from HLTV");
  asideSources.forEach((asideSource) => {
    const module = createCard({ tag: "section", className: "md3ai-aside-module", label: void 0 });
    const heading = sourceText(asideSource, [".standard-headline", "h2", "h3"]) || "More from HLTV";
    module.append(createElement("h2", "md3ai-aside-title", heading));
    const content = buildGenericColumnContent(asideSource, { className: "is-sidebar", aside: true });
    if (content) module.append(content);
    aside.append(module);
  });
  root.append(layout);
  if (aside.childElementCount) root.append(aside);
  columns.classList.add("md3ai-mounted");
  columns.append(root);
}
export {
  rebuildBrainPage
};
