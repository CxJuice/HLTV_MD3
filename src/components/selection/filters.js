import { component, createElement } from '../foundation/element.js';
import { dataAnchor } from '../navigation/link.js';
import { installUserscriptStyle } from '../../core/styles.js';
import css from './filters.css';
import { createIcon } from '../foundation/svg.js';
import { createNativeButton } from '../actions/native-button.js';
import { pageListen } from '../../core/resources.js';
const nativeTriggers = new WeakSet();
let nextBodyId = 0;
function ensureFilterChevron(trigger) {
  if (!trigger.querySelector(':scope > .md3-filter-chevron')) trigger.append(createIcon('m7 10 5 5 5-5-1.4-1.4-3.6 3.6-3.6-3.6-1.4 1.4Z', { className: 'md3-filter-chevron' }));
}

function installFilterStyles() {
  if (document.getElementById('hltv-md3-filter-styles')) return;
  const style = createElement('style'); style.id = 'hltv-md3-filter-styles'; style.textContent = css;
  installUserscriptStyle(style);
}
export function createFilterLayout(content, panel) {
  const layout = createElement('div', 'md3-filter-layout');
  layout.append(panel, content);
  return layout;
}
function createFilterPanel({ tag = 'aside', className = '', title, label } = {}) {
  installFilterStyles();
  const panel = component(createElement(tag, ('md3-filter-panel ' + className).trim()), 'filter-panel');
  if (label) panel.setAttribute('aria-label', label);
  if (title) panel.append(createElement('h2', 'md3-filter-title', title));
  return panel;
}
// Move the existing panel so native bindings, input values and group state survive a resize.
export function mountMobileFilters(layout, panel, subject) {
  if (!panel) return;
  const slot = document.createComment('filter panel');
  panel.before(slot);
  const drawer = createElement('details', 'md3-mobile-filters');
  const summary = createElement('summary', 'md3-mobile-filter-toggle', 'Filter ' + subject);
  ensureFilterChevron(summary);
  const back = createNativeButton({ className: 'md3-close-filters' });
  back.textContent = 'Back to ' + subject;
  drawer.append(summary, back);
  function collapse() {
    drawer.open = false;
    summary.focus({ preventScroll: true });
    summary.scrollIntoView({ block: 'start', behavior: 'instant' });
  }
  back.addEventListener('click', collapse);
  drawer.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && drawer.open) collapse();
  });
  const mobile = window.matchMedia('(max-width: 720px)');
  function sync() {
    if (mobile.matches) {
      layout.before(drawer);
      back.before(panel);
    } else if (drawer.parentNode) {
      slot.after(panel);
      drawer.remove();
    }
  }
  sync();
  pageListen(mobile, 'change', sync);
}
function createFilterOptions({ className = '' } = {}) {
  return createElement('div', ('md3-filter-options ' + className).trim());
}
function createFilterGroup({ title, open = false, className = '', optionsClassName = '' } = {}) {
  const group = component(createElement('details', ('md3-filter-group ' + className).trim()), 'filter-group');
  group.open = open;
  const trigger = createElement('summary', 'md3-filter-trigger', title);
  ensureFilterChevron(trigger);
  group.append(trigger, createFilterOptions({ className: optionsClassName }));
  return group;
}
function createFilterOption({ href, label, selected = false, className = '' } = {}) {
  const option = component(dataAnchor(href, ('md3-filter-option ' + className).trim(), label), 'filter-option');
  if (selected) { option.classList.add('is-selected'); option.setAttribute('aria-current', 'page'); }
  return option;
}
function createFilterField({ label, control, className = '' } = {}) {
  const field = component(createElement('label', ('md3-filter-field ' + className).trim()), 'filter-field');
  if (label) field.append(createElement('span', 'md3-filter-label', label));
  if (control) field.append(control);
  return field;
}
function markFilter(node, className, name) {
  if (!node.classList.contains(className)) node.classList.add(className);
  if (name && node.dataset.md3Component !== name) component(node, name);
}
function adoptFilterPanel(panel) {
  if (!panel) return panel;
  installFilterStyles();
  markFilter(panel, 'md3-filter-panel', 'filter-panel');
  panel.querySelectorAll(':scope > h2,:scope > header h2,:scope > .sidebar-headline').forEach(node => markFilter(node, 'md3-filter-title'));
  panel.querySelectorAll('details,.md3m-filter-section,.filter-column-con,.md3pros-edition-group').forEach(group => {
    markFilter(group, 'md3-filter-group', 'filter-group');
    const trigger = group.querySelector(':scope > summary,.md3m-filter-section-toggle,:scope > .filter-column-header,:scope > .md3pros-edition-label');
    if (trigger) { markFilter(trigger, 'md3-filter-trigger'); ensureFilterChevron(trigger); }
    if (trigger?.matches('.filter-column-header') && !nativeTriggers.has(trigger)) {
      const body = trigger.nextElementSibling;
      if (body) {
        body.id ||= 'hltv-md3-filter-body-' + ++nextBodyId;
        trigger.setAttribute('role', 'button'); trigger.tabIndex = 0;
        trigger.setAttribute('aria-controls', body.id);
        const sync = () => trigger.setAttribute('aria-expanded', String(!body.hidden && !body.classList.contains('hidden') && body.style.display !== 'none' && (!body.isConnected || getComputedStyle(body).display !== 'none')));
        trigger.addEventListener('click', () => queueMicrotask(sync));
        trigger.addEventListener('keydown', event => {
          if (event.target === trigger && ['Enter', ' '].includes(event.key)) { event.preventDefault(); trigger.click(); }
        });
        sync(); nativeTriggers.add(trigger);
      }
    }
  });
  panel.querySelectorAll('.md3r-filter-options,.md3e-filter-options,.md3m-filter-options,.md3s-map-options,.md3sl-filter-options,.md3lb-map-options,.filter-column-content,.md3pros-edition-links,.md3s-advanced-filter-content').forEach(node => markFilter(node, 'md3-filter-options'));
  panel.querySelectorAll('.md3r-filter-option,.md3e-filter-option,.md3s-map-link,.md3sl-filter-chip,.md3aw-filter-option,.md3lb-map-option,.sidebar-single-line-item,.md3pros-edition-link').forEach(node => {
    markFilter(node, 'md3-filter-option', 'filter-option');
    // Adopted links keep their native selection classes; those may change in place.
  });
  panel.querySelectorAll('.md3r-filter-field,.md3e-date-field,.md3s-filter-field,.md3sl-filter-field,.md3t-filter-field,.md3lb-filter-field,.explorer-quick-filter').forEach(node => {
    markFilter(node, 'md3-filter-field', 'filter-field');
  });
  panel.querySelectorAll('.md3m-filter-row,.md3t-filter-toggle').forEach(node => markFilter(node, 'md3-filter-choice'));
  panel.querySelectorAll('.md3s-filter-grid,.md3t-filter-grid,.md3lb-filter-grid,.md3s-filter-row').forEach(node => markFilter(node, 'md3-filter-fields'));
  panel.querySelectorAll('.md3-filter-group').forEach(group => {
    const parent = group.parentElement;
    if (parent !== panel && parent.querySelectorAll(':scope > .md3-filter-group').length > 1) markFilter(parent, 'md3-filter-stack');
  });
  return panel;
}
export { createFilterPanel, createFilterGroup, createFilterOptions, createFilterOption, createFilterField, adoptFilterPanel };
