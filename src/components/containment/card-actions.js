import { createElement, component } from '../foundation/element.js';
export function createCardActions({ tag = 'div', className = '', label } = {}) {
  const actions = component(createElement(tag, className), 'card-actions');
  if (label) { actions.setAttribute('role', 'group'); actions.setAttribute('aria-label', label); }
  return actions;
}
