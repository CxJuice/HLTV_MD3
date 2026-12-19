import { createElement, component } from '../foundation/element.js';
import { materialControl } from '../foundation/material.js';

export function createMaterialListItem({ className = '', href, headline, start, end } = {}) {
  const item = materialControl('md-list-item', 'list-item', { className });
  if (href) {
    item.type = 'link';
    item.href = href;
  }
  for (const [slot, value] of [['start', start], ['headline', headline], ['end', end]]) {
    if (value == null) continue;
    const content = typeof value === 'string' ? createElement('span', '', value) : value;
    content.slot = slot;
    item.append(content);
  }
  return item;
}

export function createListItem({ tag = 'li', className = '', label } = {}) {
  return component(createElement(tag, className, label), 'list-item');
}
