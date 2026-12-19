import { createElement, component } from '../foundation/element.js';
export function createStatus({ tag = 'p', className = '', label, kind = 'status' } = {}) {
  const status = component(createElement(tag, className, label), 'status', kind);
  status.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  return status;
}
