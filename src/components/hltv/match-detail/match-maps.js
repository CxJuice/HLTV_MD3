import { createElement } from '../../foundation/element.js';
import { createCard } from '../../containment/card.js';
import { attachExpansion } from '../../containment/expansion.js';
import { PageMutationObserver, PageResourceScope, resourcesState, pageFrame, pageListen } from '../../../core/resources.js';
import { buildMatchMapCard } from './match-map-card.js';
import { buildMatchVetoSimulation, buildVetoStep } from './match-veto-simulation.js';
import { collectMatchMaps } from './match-maps-model.js';

function buildMatchMaps(source, onMapsChange, teams) {
  if (!source) return null;
  const section = createCard({ tag:'section', className:'md3md-card md3md-maps' });
  section.id = 'hltv-md3-match-maps';
  const header = createElement('header', 'md3md-card-header');
  const format = createElement('p', 'md3md-format');
  header.append(createElement('h2', 'md3md-card-title', 'Maps'), format);
  section.append(header);
  const content = createElement('div', 'md3md-map-content');
  section.append(content);
  const owner = resourcesState.activePageScope;
  const state = {};
  const host = source.closest('.match-page') || source.parentElement || source;
  let previous = null;
  let childScope;
  let pending = false;
  owner.observers.add({ pause:() => childScope?.pause(), resume:() => { childScope?.resume(); schedule(); }, disconnect:() => childScope?.dispose() });
  owner.cleanups.add(() => childScope?.dispose());
  const render = () => {
    const current = host === source ? source : host.querySelector('.maps');
    if (!current) return;
    source = current;
    const data = collectMatchMaps(source);
    if (previous?.signature === data.signature) return;
    if (!previous || data.confirmed && !previous.confirmed) state.enabled = !data.confirmed && data.nativeEnabled;
    else if (previous.nativeEnabled !== data.nativeEnabled) state.enabled = !data.confirmed && data.nativeEnabled;
    if (!previous || previous.nativeOption !== data.nativeOption) state.selectedIndex = data.nativeOption;
    previous = data;
    onMapsChange?.(data);
    const vetoOpen = content.querySelector('.md3md-veto')?.dataset.expanded === 'true';
    const focused = content.contains(document.activeElement) ? document.activeElement : null;
    const focusTab = focused?.closest('[role="tab"]')?.textContent.trim();
    const focusSwitch = Boolean(focused?.closest('md-switch'));
    const focusHref = focused?.closest('a[href]')?.getAttribute('href');
    childScope?.dispose();
    childScope = new PageResourceScope();
    const activeScope = resourcesState.activePageScope;
    resourcesState.activePageScope = childScope;
    try {
      const fragment = document.createDocumentFragment();
      format.textContent = data.format;
      format.hidden = !data.format;
      const real = createElement('div', 'md3md-real-maps');
      if (data.confirmed) real.append(createElement('p', 'md3md-map-confirmed', 'Confirmed maps'));
      const grid = createElement('div', 'md3md-map-grid');
      data.maps.forEach((map, index) => grid.append(buildMatchMapCard(map, index + 1)));
      if (grid.childElementCount) real.append(grid);
      if (data.vetoes.length) {
        const list = createElement('ol', 'md3md-veto-list');
        data.vetoes.forEach((label, index) => list.append(buildVetoStep(label, index, { teams })));
        const veto = createElement('section', 'md3md-veto');
        veto.id = 'hltv-md3-match-veto';
        veto.append(createElement('h3', 'md3md-card-title', 'Map veto'), list);
        real.append(attachExpansion(veto, vetoOpen));
      }
      const simulation = buildMatchVetoSimulation(source, real, state, teams);
      if (simulation) fragment.append(simulation);
      fragment.append(real);
      content.replaceChildren(fragment);
      if (focusTab) Array.from(content.querySelectorAll('[role="tab"]')).find(tab => tab.textContent.trim() === focusTab)?.focus({ preventScroll:true });
      else if (focusSwitch) content.querySelector('md-switch')?.focus({ preventScroll:true });
      else if (focusHref) Array.from(content.querySelectorAll('a[href]')).find(link => link.getAttribute('href') === focusHref)?.focus({ preventScroll:true });
    } finally { resourcesState.activePageScope = activeScope; }
  };
  render();
  const schedule = () => {
    if (pending) return;
    pending = true;
    pageFrame(() => {
      pending = false;
      if (!section.isConnected) return;
      render();
    });
  };
  const containsMaps = node => node instanceof Element && (node.matches('.maps') || node.querySelector('.maps'));
  const observer = new PageMutationObserver(records => {
    if (records.some(record => {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      return target?.closest('.maps') || record.type === 'childList' && [...record.addedNodes, ...record.removedNodes].some(containsMaps);
    })) schedule();
  });
  observer.observe(host, { subtree:true, childList:true, characterData:true, attributes:true, attributeFilter:['class','checked','src','srcset','href','data-src'] });
  pageListen(host, 'change', event => { if (event.target instanceof Element && event.target.closest('.maps')) schedule(); });
  return section;
}

export { buildMatchMaps };
