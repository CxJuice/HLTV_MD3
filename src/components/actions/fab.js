import { materialControl } from '../foundation/material.js';
export function createFab({ label, ...options } = {}) {
  const button = materialControl('md-fab', 'fab', options, 'standard');
  if (label != null) button.label = label;
  return button;
}
