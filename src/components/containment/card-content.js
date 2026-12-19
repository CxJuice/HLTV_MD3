import { createElement, component } from '../foundation/element.js';
export function createCardContent({ tag = 'div', className = '', label } = {}) {
  return component(createElement(tag, className, label), 'card-content');
}
