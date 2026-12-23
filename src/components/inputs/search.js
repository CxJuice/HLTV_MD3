import { createElement, component } from '../foundation/element.js';
import { createIcon } from '../foundation/svg.js';
import { createTextField } from './text-field.js';
export function createSearch({ label, action = '/search', name = 'query', placeholder = label, className = '' } = {}) {
  const form = component(createElement('form', className), 'search');
  form.setAttribute('role', 'search');
  form.action = action; form.method = 'get';
  const input = createTextField({ ariaLabel: label, name });
  input.type = 'search'; input.placeholder = placeholder || '';
  const icon = createIcon('M16 16l5 5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0');
  icon.setAttribute('slot', 'leading-icon');
  input.append(icon);
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.append(input);
  return form;
}
