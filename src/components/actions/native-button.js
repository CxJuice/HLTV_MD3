import { createElement, component, configureControl } from '../foundation/element.js';
// Native actions inside compound controls retain their DOM contract.
export function createNativeButton(options = {}) {
  const button = configureControl(component(createElement('button', options.className), 'button', 'native'), options);
  button.type = 'button';
  return button;
}
