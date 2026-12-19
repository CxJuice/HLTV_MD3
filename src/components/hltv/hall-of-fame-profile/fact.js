import { createElement } from "../../foundation/element.js";
function appendFact(parent, label, value) {
  const fact = createElement("div", "md3hfp-fact");
  fact.append(createElement("span", "md3hfp-fact-label", label), createElement("strong", "md3hfp-fact-value", value));
  parent.append(fact);
}
export {
  appendFact
};
