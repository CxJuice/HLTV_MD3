import {createListItem} from "../components/collections/list-item.js";
import { createElement } from "../components/foundation/element.js";
import { createPillAction, createActionLink, createButton } from "../components/actions/button.js";
import { createTextField } from "../components/inputs/text-field.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText } from "../data/source.js";
import { createCard } from "../components/containment/card.js";
import { createList } from "../components/collections/list.js";
import { installForumStyles } from "../components/hltv/forums/styles.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";

function appendRuleText(parent, source) {
  for (const node of source.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) parent.append(node.textContent);
    if (!(node instanceof Element) || node.matches("script,style,[hidden]")) continue;
    if (node.matches("br")) parent.append(createElement("br"));
    else if (node.matches("a[href]") && safeProfileHref(node.getAttribute("href"))) {
      parent.append(dataAnchor(node.getAttribute("href"), "md3f-rule-link", node.textContent));
    } else appendRuleText(parent, node);
  }
}

function rebuildForumHome() {
  const grid = document.querySelector(".colCon");
  const listSource = document.querySelector(".contentCol .forumlist");
  const rulesSource = document.querySelector(".contentCol .forum-rules .newstext-con");
  if (!grid || !listSource || document.getElementById("hltv-md3-forums-root")) return;
  const root = createElement("main", "md3-forums-root");
  root.id = "hltv-md3-forums-root";
  root.setAttribute("aria-label", "HLTV forums");
  const layout = createElement("div", "md3f-layout");
  const main = createElement("div", "md3f-main");
  const searchSource = listSource.querySelector("form.forum-search-box");
  const search = createElement("form", "md3f-search");
  search.action = searchSource?.getAttribute("action") || "/forums/search";
  search.method = searchSource?.getAttribute("method") || "get";
  const input = createTextField({ label: "Search forums", ariaLabel: "Search forums", className: "md3f-search-field" });
  input.type = "search";
  input.name = searchSource?.querySelector("input[name]")?.name || "query";
  // The text field's native input lives in its shadow root, outside this form.
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.isComposing || event.defaultPrevented) return;
    event.preventDefault();
    search.requestSubmit();
  });
  const submit = createButton({ variant: "filled", label: "Search", className: "md3f-search-button", type: "submit" });
  search.append(input, submit);
  main.append(search);
  const categories = createElement("section", "md3f-category-section");
  const categoryHeader = createElement("header", "md3f-section-header");
  categoryHeader.append(createElement("h1", "md3f-title", "Forum categories"));
  const rulesLink = listSource.querySelector(".forumRules[href]");
  if (rulesLink) categoryHeader.append(createActionLink(rulesLink.getAttribute("href"), "md3f-section-action", "Forum rules", { primary: false, compact: false }));
  categories.append(categoryHeader);
  const cards = createElement("div", "md3f-category-grid");
  Array.from(listSource.querySelectorAll(".forumContainer")).forEach((source) => {
    const linkSource = source.querySelector(".forumDesc a[href]");
    if (!linkSource) return;
    const card = dataAnchor(linkSource.getAttribute("href"), "md3f-category-card");
    const copy = createElement("span", "md3f-category-copy");
    copy.append(createElement("strong", "md3f-category-title", sourceText(source, [".forumTitle"]) || "Forum"));
    copy.append(createElement("span", "md3f-category-description", sourceText(source, [".forumDesc .forumDesc"])));
    card.append(copy);
    const activity = sourceText(source, [".forumAct"]);
    if (activity) card.append(createElement("span", "md3f-category-activity", activity));
    cards.append(card);
  });
  categories.append(cards);
  main.append(categories);
  if (rulesSource) {
    const rulesCard = createCard({ tag: "section", className: "md3f-rules-card", label: void 0 });
    rulesCard.append(createElement("h2", "md3f-rules-title", sourceText(rulesSource, ["h2"]) || "House rules"));
    let currentSection = null;
    let sectionIndex = 0;
    const createRuleSection = (title, expanded = false) => {
      const section = createElement("div", "md3f-rule-section");
      const contentId = `md3f-rule-content-${sectionIndex++}`;
      const trigger = createButton({ variant: "text", className: "md3f-rule-trigger" });
      trigger.type = "button";
      trigger.setAttribute("aria-expanded", String(expanded));
      trigger.setAttribute("aria-controls", contentId);
      const label = createElement("span", "md3f-rule-label", title);
      const chevron = createElement("span", "md3f-rule-chevron", "⌄");
      chevron.setAttribute("aria-hidden", "true");
      trigger.append(label, chevron);
      const content = createElement("div", "md3f-rule-content");
      content.id = contentId;
      content.setAttribute("role", "region");
      content.setAttribute("aria-label", title);
      content.hidden = !expanded;
      trigger.addEventListener("click", () => {
        const open = trigger.getAttribute("aria-expanded") !== "true";
        trigger.setAttribute("aria-expanded", String(open));
        content.hidden = !open;
      });
      section.append(trigger, content);
      rulesCard.append(section);
      return content;
    };
    Array.from(rulesSource.children).forEach((source) => {
      if (source.tagName === "H2") {
        if (/^HOUSE RULES$/i.test(source.textContent.trim())) return;
        currentSection = createRuleSection(source.textContent.trim());
        return;
      }
      if (!currentSection) {
        currentSection = createRuleSection("Introduction", true);
      }
      if (source.tagName === "UL") {
        const list = createList({ tag: "ul", className: "" });
        Array.from(source.children).filter((item) => item.tagName === "LI").forEach((item) => {
          const entry = createListItem();
          appendRuleText(entry, item);
          list.append(entry);
        });
        if (list.childElementCount) currentSection.append(list);
      } else if (source.textContent.trim()) {
        const paragraph = createElement(source.matches("blockquote") ? "blockquote" : "p");
        appendRuleText(paragraph, source);
        currentSection.append(paragraph);
      }
    });
    main.append(rulesCard);
  }
  layout.append(main);
  root.append(layout);
  grid.classList.add("md3-forums-mounted");
  grid.append(root);
  installForumStyles();
}
export {
  rebuildForumHome
};
