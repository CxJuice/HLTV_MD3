import { createElement } from "../../foundation/element.js";
function decorateResultHeader(root) {
  const hero = root.querySelector(".md3ms-hero");
  if (!hero) return;
  const score = hero.querySelector(".md3ms-scoreline"), copy = createElement("div", "md3c-hero-copy");
  Array.from(hero.children).filter((node) => node !== score).forEach((node) => copy.append(node));
  hero.append(copy);
  if (score) hero.append(score);
  else hero.classList.add("md3c-context-hero");
}
export {
  decorateResultHeader
};
