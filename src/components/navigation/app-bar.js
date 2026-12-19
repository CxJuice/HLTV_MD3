import { createElement, component } from '../foundation/element.js';
export function createAppBar({ id, className = '' } = {}) {
  const bar = component(createElement('header', className), 'app-bar', 'top');
  if (id) bar.id = id;
  return bar;
}
