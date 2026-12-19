import { renderProfileDataNode } from "./data-node.js";
function appendProfileTableCellValue(target, sourceCell) {
  const rendered = renderProfileDataNode(sourceCell, { remaining: 100, images: 4 });
  if (!rendered) return;
  Array.from(rendered.childNodes).forEach((child) => target.append(child));
}
export {
  appendProfileTableCellValue
};
