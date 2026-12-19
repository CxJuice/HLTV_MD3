import { createNativeButton } from '../actions/native-button.js';
import { component } from '../foundation/element.js';
export function createTabTrigger(options = {}) {
  return component(createNativeButton(options), 'tab', 'native');
}
