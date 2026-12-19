import { createElement, component } from '../foundation/element.js';
import { createIcon } from '../foundation/svg.js';
export function createNavigationDestination({ label, href, icon, current = false, className = '' } = {}) {
  const link = component(createElement('a', className), 'navigation-destination');
  link.href = href;
  if (current) link.setAttribute('aria-current', 'page');
  if (icon) { link.setAttribute('aria-label', label); link.append(createIcon(icon), createElement('span', '', label)); }
  else if (label != null) link.textContent = label;
  return link;
}
