import { createElement } from '../../foundation/element.js';
import { revealContent } from '../../foundation/motion.js';
import { nextComponentId } from '../../foundation/id.js';
import { createTabs } from '../../navigation/tabs.js';
import { createLabeledSwitch } from '../../selection/switch.js';
import { sourceImage } from '../../../data/source.js';
import { appendDataImage } from '../../media/image.js';
import { buildMatchMapCard } from './match-map-card.js';

const text = node => node?.textContent.replace(/\s+/g, ' ').trim() || '';

function caption(title, metric) {
  const header = createElement('div', 'md3md-simulation-caption');
  header.append(createElement('h4', '', title), createElement('span', '', metric));
  return header;
}

const teamKey = name => name?.replace(/\s+/g, ' ').trim().toLowerCase();

function appendVetoLogo(parent, logo, alt = '') {
  const image = appendDataImage(parent, logo, 'md3md-simulation-team-logo', alt);
  image?.addEventListener('error', () => {
    // A single crest on the leftover map would imply a pick.
    if (alt) parent.replaceChildren();
    else image.remove();
  }, { once: true });
}

// Both predicted and confirmed vetoes use the same actions, in different tenses.
function buildVetoStep(label, index, { teams = [], image, confidence = null } = {}) {
  const row = createElement('li', confidence === null ? 'md3md-veto-item' : 'md3md-simulation-step');
  const number = createElement('span', 'md3md-veto-number', String(index + 1));
  number.setAttribute('aria-hidden', 'true');
  row.append(number);
  const action = label.match(/^(.+) (removes|removed|bans|banned|picks|picked) (.+)$/i);
  const remaining = label.match(/^(.+?) (?:is |was )?left over$/i);
  const team = createElement('span', 'md3md-veto-team');
  if (action || remaining) {
    const kind = remaining ? 'remaining' : /^pick/i.test(action[2]) ? 'pick' : 'ban';
    row.dataset.action = kind;
    if (action) {
      // Veto order can change mid-series. Match the team name, never the step number.
      const key = teamKey(action[1]);
      const side = teams.find(({ name, logo }) => teamKey(name) === key || teamKey(logo?.alt) === key);
      appendVetoLogo(team, side?.logo || image);
      team.append(createElement('span', '', action[1]));
    } else if (teams.length === 2 && teams.every(side => side.logo)) {
      appendVetoLogo(team, teams[0].logo, teams[0].name);
      team.append(createElement('span', '', 'vs'));
      appendVetoLogo(team, teams[1].logo, teams[1].name);
    }
    team.setAttribute('translate', 'no');
    const badge = createElement('span', 'md3md-veto-action', {pick:'Pick', ban:'Ban', remaining:'Left over'}[kind]);
    const map = createElement('strong', 'md3md-veto-map', remaining ? remaining[1] : action[3]);
    map.setAttribute('translate', 'no');
    row.append(team, badge, map);
  } else {
    if (image) appendVetoLogo(team, image);
    team.append(createElement('span', '', label));
    row.append(team);
  }
  if (confidence !== null) row.append(createElement('strong', 'md3md-simulation-chance', confidence));
  return row;
}

function buildMatchVetoSimulation(source, realMaps, state = {}, teams) {
  const native = source.querySelector('.simulated-veto');
  if (!native) return null;
  const branches = Array.from(native.querySelectorAll('.simulated-veto-alt'));
  const options = branches.map((branch, index) => {
    const key = /(?:^|\s)simulated-veto-alt--(\d+)(?:\s|$)/.exec(branch.className)?.[1];
    const control = key == null ? null : source.querySelector(`#simulated-veto-alt-${key}`);
    const label = control && source.querySelector(`label[for="${control.id}"]`);
    const maps = key == null ? [] : Array.from(source.querySelectorAll(`.simulated-veto-alt--${key} .mapholder`));
    const team = label?.querySelector("img[alt]")?.alt;
    let title = text(label);
    if (team && /^starts\b/i.test(title)) title = team + " " + title;
    if (/^(2nd|3rd)$/i.test(title)) title += " most likely";
    return { branch, maps, control, label: title || `Option ${index + 1}` };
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
    const changed = enabled !== value;
    enabled = value;
    state.enabled = enabled;
    panel.hidden = !enabled;
    tabs.hidden = !enabled;
    realMaps.hidden = enabled;
    if (changed) revealContent(enabled ? panel : realMaps);
  };
  const toggle = createLabeledSwitch({ label:'Simulated', selected:enabled, onChange:setEnabled, className:'md3md-simulation-toggle' });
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
    option.branch.querySelectorAll('.simulated-veto-step').forEach((step, position) => {
      const original = step.firstElementChild;
      if (!original) return;
      const image = sourceImage(original, '.simulated-veto-team-logo img', 32);
      const copy = original.cloneNode(true);
      copy.querySelectorAll('.simulated-veto-team-logo, svg, .simulated-veto-tooltip').forEach(node => node.remove());
      const label = text(copy).replace(/^\d+\.\s*/, '');
      const confidence = text(step.querySelector('.simulated-veto-step-chance'));
      steps.append(buildVetoStep(label, position, { teams, image, confidence }));
    });
    const columns = createElement('div', 'md3md-simulation-columns');
    const veto = createElement('div', 'md3md-simulation-veto');
    veto.append(caption('Veto order', 'Confidence'), steps);
    const summary = text(option.branch.querySelector('.simulated-veto-maps-line'));
    columns.append(veto);
    let summaryParent = veto;
    if (option.maps.length) {
      const forecast = createElement('div', 'md3md-simulation-forecast');
      const grid = createElement('div', 'md3md-map-grid md3md-simulation-maps');
      grid.setAttribute('aria-label', `${option.label} predicted maps`);
      option.maps.forEach(map => grid.append(buildMatchMapCard(map)));
      forecast.append(caption('Predicted maps', 'Play probability'), grid);
      columns.append(forecast);
      summaryParent = forecast;
    }
    if (summary) summaryParent.append(createElement('p', 'md3md-simulation-summary', summary));
    body.replaceChildren(columns);
  };
  const tabs = createTabs({ label:'Veto scenarios', items, onSelect:render, className:'md3-result-tabs md3md-simulation-tabs' });
  heading.append(tabs, toggle);
  panel.append(body);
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
    for (const line of explanations) details.append(createElement('p', 'md3md-simulation-help', line));
    panel.append(details);
  }
  render(active);
  setEnabled(enabled);
  return root;
}

export { buildMatchVetoSimulation, buildVetoStep };
