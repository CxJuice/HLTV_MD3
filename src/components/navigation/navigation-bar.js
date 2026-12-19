import { createElement, component } from '../foundation/element.js';
export function createNavigationBar({ id, label, className = '' } = {}) {
  const bar = component(createElement('nav', className), 'navigation-bar');
  if (id) bar.id = id;
  if (label) bar.setAttribute('aria-label', label);
  return bar;
}
