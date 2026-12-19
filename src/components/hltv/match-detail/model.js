import { sourceText } from "../../../data/source.js";
import { nodeText } from "../../foundation/text.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
function matchIdentity(source, selector, className) {
  const link = source?.querySelector(selector);
  const name = sourceText(link, [".player-nick", ".text-ellipsis"]) || nodeText(link);
  const identity = link ? dataAnchor(link.getAttribute("href"), className, name) : createElement("span", className, name);
  const fullName = sourceText(link, [".gtSmartphone-only"]) || link?.title;
  if (fullName) identity.title = fullName;
  return identity;
}
export {
  matchIdentity
};
