import { createNativeButton } from '../actions/native-button.js';
import { component } from '../foundation/element.js';
import { materialControl } from '../foundation/material.js';
export function createSegmentedButton({ selected, ...options } = {}) {
  const button = component(createNativeButton(options), 'segmented-button', 'single-select');
  if (selected != null) button.setAttribute('aria-pressed', String(Boolean(selected)));
  return button;
}
// Material Web's experimental segmented button requires its matching set.
export function createMaterialSegmentedSet({ className, ariaLabel } = {}) {
  return materialControl('md-outlined-segmented-button-set', 'segmented-set', { className, ariaLabel });
}
export function createMaterialSegmentedButton({ label, selected = false, className } = {}) {
  const button = materialControl('md-outlined-segmented-button', 'segmented-button', { className }, 'single-select');
  button.label = label || ''; button.selected = Boolean(selected); button.noCheckmark = true;
  return button;
}
