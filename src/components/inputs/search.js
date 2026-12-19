import { createElement, component } from '../foundation/element.js';
import { createTextField } from './text-field.js';
export function createSearch({ label, action = '/search', name = 'query', placeholder = label, className = '' } = {}) {
  const form = component(createElement('form', className), 'search');
  form.action = action; form.method = 'get';
  const input = createTextField({ ariaLabel: label, name });
  input.type = 'search'; input.placeholder = placeholder || '';
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.isComposing && !event.defaultPrevented) {
      event.preventDefault();
      form.requestSubmit();
    }
  });
  form.append(input);
  return form;
}
