import { createElement } from '../../foundation/element.js';
import { nextComponentId } from '../../foundation/id.js';
import { createTabs } from '../../navigation/tabs.js';
import { createLabeledSwitch } from '../../selection/switch.js';
import { sourceImage } from '../../../data/source.js';
import { appendDataImage } from '../../media/image.js';
import { buildMatchMapCard } from './match-map-card.js';

const text = node => node?.textContent.replace(/\s+/g, ' ').trim() || '';

function buildMatchVetoSimulation(source, realMaps, state = {}) {
  const native = source.querySelector('.simulated-veto');
  if (!native) return null;
  const branches = Array.from(native.querySelectorAll('.simulated-veto-alt'));
  const options = branches.map((branch, index) => {
    const key = /(?:^|\s)simulated-veto-alt--(\d+)(?:\s|$)/.exec(branch.className)?.[1];
    const control = key == null ? null : source.querySelector(`#simulated-veto-alt-${key}`);
    const label = control && source.querySelector(`label[for="${control.id}"]`);
    const maps = key == null ? [] : Array.from(source.querySelectorAll(`.simulated-veto-alt--${key} .mapholder`));
    return { branch, maps, control, label:text(label) || `Option ${index + 1}` };
  });
  if (!options.length || options.some(option => !option.branch.querySelector('.simulated-veto-step'))) return null;
  const root = createElement('section', 'md3md-simulation');
  root.setAttribute('aria-label', 'Map veto simulation');
  const heading = createElement('div', 'md3md-simulation-heading');
  heading.append(createElement('h3', 'md3md-simulation-title', 'Veto simulation'));
  const panel = createElement('div', 'md3md-simulation-content');
  const switchSource = source.querySelector('.simulated-veto-toggle-input');
  let enabled = state.enabled ?? (switchSource ? switchSource.checked : true);
  const setEnabled = value => {
    enabled = value;
    state.enabled = enabled;
    panel.hidden = !enabled;
    realMaps.hidden = enabled;
  };
  heading.append(createLabeledSwitch({ label:'Simulated', selected:enabled, onChange:setEnabled, className:'md3md-simulation-toggle' }));
  root.append(heading, panel);
  const panelId = nextComponentId('md3md-veto-panel');
  const active = Math.min(options.length - 1, state.selectedIndex ?? Math.max(0, options.findIndex(option => option.control?.checked)));
  const body = createElement('div', 'md3md-simulation-branch');
  body.id = panelId;
  body.setAttribute('role', 'tabpanel');
  body.tabIndex = 0;
  const items = options.map((option, index) => ({ label:option.label, value:index, selected:index === active, panel:panelId, id:nextComponentId('md3md-veto-tab') }));
  const render = index => {
    const option = options[index];
    if (!option) return;
    state.selectedIndex = index;
    body.setAttribute('aria-labelledby', items[index].id);
    const steps = createElement('ol', 'md3md-simulation-steps');
    Array.from(option.branch.querySelectorAll('.simulated-veto-step')).forEach(step => {
      const row = createElement('li', 'md3md-simulation-step');
      const copy = createElement('span', 'md3md-simulation-step-copy');
      const original = step.firstElementChild;
      if (original) {
        // Copy only readable text and team emblems; omit native SVG marks,
        // hidden tooltips and duplicated responsive labels.
        const clone = original.cloneNode(true);
        clone.querySelectorAll('.simulated-veto-team-logo').forEach(logo => logo.remove());
        const image = sourceImage(original, '.simulated-veto-team-logo img', 32);
        if (image) appendDataImage(copy, image, 'md3md-simulation-team-logo', '');
        copy.append(createElement('span', '', text(clone).replace(/^\d+\.\s*/, '')));
      }
      row.append(copy, createElement('strong', 'md3md-simulation-chance', text(step.querySelector('.simulated-veto-step-chance'))));
      steps.append(row);
    });
    const columns = createElement('div', 'md3md-simulation-columns');
    const veto = createElement('div', 'md3md-simulation-veto');
    veto.append(createElement('span', 'md3md-simulation-caption', 'Confidence'), steps);
    const summary = text(option.branch.querySelector('.simulated-veto-maps-line'));
    if (summary) veto.append(createElement('p', 'md3md-simulation-summary', summary));
    columns.append(veto);
    if (option.maps.length) {
      const grid = createElement('div', 'md3md-map-grid md3md-simulation-maps');
      grid.setAttribute('aria-label', `${option.label} predicted maps`);
      option.maps.forEach(map => grid.append(buildMatchMapCard(map)));
      columns.append(grid);
    }
    body.replaceChildren(columns);
  };
  const tabs = createTabs({ label:'Veto scenarios', items, onSelect:render, className:'md3-result-tabs md3md-simulation-tabs' });
  panel.append(tabs, body);
  const chancesSource = native.querySelector('.simulated-veto-chances');
  if (chancesSource) {
    const details = createElement('details', 'md3md-simulation-probabilities');
    details.open = Boolean(state.chancesOpen);
    details.addEventListener('toggle', () => { state.chancesOpen = details.open; });
    details.append(createElement('summary', '', 'Map chances'));
    const list = createElement('dl', 'md3md-simulation-chances');
    chancesSource.querySelectorAll('.simulated-veto-step').forEach(step => {
      const row = createElement('div');
      row.append(createElement('dt', '', text(step.firstElementChild)), createElement('dd', '', text(step.querySelector('.simulated-veto-step-chance'))));
      list.append(row);
    });
    details.append(list);
    // Tooltip wrappers are not displayed as one undifferentiated format string.
    const explanations = Array.from(native.querySelectorAll('.simulated-veto-tooltip')).map(text);
    if (explanations.length) details.append(createElement('p', 'md3md-simulation-help', explanations.join(' ')));
    panel.append(details);
  }
  render(active);
  setEnabled(enabled);
  return root;
}

export { buildMatchVetoSimulation };
