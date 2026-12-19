import { component, createElement } from "../foundation/element.js";
import { createActionLink } from "../actions/button.js";
import { createCardActions } from './card-actions.js';
function createCardHeader({ title, href, action } = {}) {
  const header = component(createElement("header", "md3n-module-header md3-card-header"), "card-header");
  header.append(createElement("h2", "md3n-module-title", title));
  const actions = createCardActions({ tag: 'span', className: 'md3-card-header-actions' });
  if (href && action) actions.append(createActionLink(href, "md3n-module-action", action, { compact: true }));
  header.append(actions);
  return header;
}
export {
  createCardHeader
};
