import { createSectionLink } from "../../navigation/section-link.js";
import { createElement } from "../../foundation/element.js";

export function createProfileSections() {
  const navigation = createElement("nav", "md3hfp-section-nav");
  navigation.setAttribute("aria-label", "Hall of Fame profile sections");
  const content = createElement("div", "md3hfp-content-grid");

  function add(name, title, body, { label = title, anchor = name, wide = false } = {}) {
    if (!body) return;
    const section = createElement("section", "md3hfp-section" + (wide ? " is-wide" : ""));
    section.id = "md3hfp-" + name;
    section.append(createElement("h2", "md3hfp-section-title", title), body);
    content.append(section);
    navigation.append(createSectionLink("#" + anchor, "md3hfp-nav-link", label, section, { smooth: true }));
  }

  return { navigation, content, add };
}
