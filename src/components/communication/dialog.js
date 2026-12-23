import { materialControl } from '../foundation/material.js';
import { createElement } from '../foundation/element.js';

export function createDialog({ className, title, message, actions }) {
  const dialog = materialControl('md-dialog', 'dialog', { className, ariaLabel: title });
  dialog.quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const [slot, text] of [['headline', title], ['content', message]]) {
    const block = createElement('div', '', text);
    block.slot = slot;
    dialog.append(block);
  }
  actions.slot = 'actions';
  dialog.append(actions);
  return dialog;
}
