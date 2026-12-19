import { createCard } from "../containment/card.js";
import { createCardHeader } from "../containment/card-header.js";
import { createElement } from "../foundation/element.js";
import { createList } from "../collections/list.js";
import { buildDataRow } from "./feed/row.js";
import { createCardContent } from '../containment/card-content.js';
function buildModule(title, href, action, className) {
  const section = createCard({ tag: "section", className: "md3n-module " + (className || ""), label: void 0 });
  const header = createCardHeader({ title, href, action });
  const content = createCardContent({ className: 'md3n-module-content' });
  section.append(header, content);
  return { section, content };
}
function addList(module, items, kind) {
  if (!items?.length) return;
  const list = createList({ tag: "div", className: "md3n-list" });
  items.forEach((item) => list.append(buildDataRow(item, kind)));
  module.content.append(list);
}
export {
  addList,
  buildModule
};
