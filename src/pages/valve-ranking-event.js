import { createElement } from '../components/foundation/element.js';
import { buildRankingNavigation } from '../components/hltv/ranking/navigation.js';
import { buildRankingTeamCard } from '../components/hltv/ranking/team-card.js';
import { installRankingStyles } from '../components/hltv/ranking/styles.js';
import { installUserscriptStyle } from '../core/styles.js';
import { PageMutationObserver } from '../core/resources.js';
import styles from '../components/hltv/ranking/styles/event.css';

// Keep each row paired with its original chart, including the invite cutoff
// between teams. HLTV owns the expansion, calculations and tooltip bindings.
function addTeamSearch(table) {
  const rows = Array.from(table.querySelectorAll('tr.vrs-simulation-row'), row => {
    const detail = row.nextElementSibling;
    const control = row.querySelector('.team-toggle');
    const name = row.querySelector('.team-name')?.textContent.trim() || '';
    if (!control || !detail?.matches('.vrs-team-details')) return null;
    control.tabIndex = 0;
    control.setAttribute('role', 'button');
    control.setAttribute('aria-label', name);
    control.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      control.click();
    });
    const sync = () => {
      const open = !detail.classList.contains('hidden');
      control.setAttribute('aria-expanded', String(open));
      // A large event contains tens of thousands of hidden chart nodes.
      if (open) detail.dataset.hltvMd3Ui = 'true';
    };
    sync();
    return { row, detail, sync, name: name.toLowerCase() };
  }).filter(Boolean);
  if (!rows.length) return;
  const byDetail = new Map(rows.map(item => [item.detail, item]));
  const observer = new PageMutationObserver(records => {
    for (const record of records) byDetail.get(record.target)?.sync();
  });
  observer.observe(table, { attributes: true, subtree: true, attributeFilter: ['class'] });
  const tools = createElement('div', 'md3ve-search');
  const search = createElement('input');
  search.type = 'search';
  search.placeholder = 'Search teams';
  search.setAttribute('aria-label', 'Search teams');
  const count = createElement('span');
  count.setAttribute('role', 'status');
  const cut = table.querySelector('.vrs-simulation-cut');
  const update = () => {
    const query = search.value.trim().toLowerCase();
    let matches = 0;
    for (const { row, detail, name } of rows) {
      const hide = !name.includes(query);
      row.hidden = detail.hidden = hide;
      if (!hide) matches++;
    }
    if (cut) cut.hidden = !!query;
    count.textContent = matches + ' / ' + rows.length;
  };
  search.addEventListener('input', update);
  update();
  tools.append(createElement('h3', '', 'Invite chances'), count, search);
  const scroll = createElement('div', 'md3ve-table');
  table.before(tools, scroll);
  scroll.append(table);
}

function decorateSimulation(simulation) {
  for (const region of simulation.querySelectorAll('.valve-ranking-region-header')) {
    const stories = region.nextElementSibling;
    const race = stories?.matches('.vrs-storylines') && stories.querySelector('.vrs-race');
    if (race) race.prepend(region);
  }
  for (const table of simulation.querySelectorAll('.vrs-simulation-table')) addTeamSearch(table);
  for (const field of simulation.querySelectorAll('.vrs-what-if-pick')) {
    const row = field.closest('.vrs-what-if-row');
    if (!row) continue;
    const names = Array.from(row.querySelectorAll('.vrs-story-name,.vrs-what-if-event-name'), node => node.textContent.trim());
    if (names.length) field.setAttribute('aria-label', names.join(' vs '));
  }
  for (const name of simulation.querySelectorAll('.team-name,.vrs-story-name,.vrs-what-if-event-name,.vrs-key-event-name')) name.translate = false;
}

function decorateRegion(region) {
  for (const group of region.querySelectorAll('.valve-ranking-region-spot')) {
    const list = createElement('div', 'md3r-list-card');
    for (const row of group.querySelectorAll('.ranked-team')) {
      const card = buildRankingTeamCard(row);
      if (card) {
        if (!row.querySelector('.change')) card.querySelector('.md3r-movement')?.remove();
        list.append(card);
        row.remove();
      } else list.append(row);
    }
    if (list.childElementCount) group.append(list);
  }
}

function arrangeHeading(source) {
  const title = source.querySelector('.regional-ranking-header');
  const description = source.querySelector('.ranking-description');
  const top = source.querySelector('.vrs-simulation-top');
  let meta;
  if (title) {
    // Keep the native scenario dialog inside its simulation container.
    const header = top || createElement('header');
    if (top) title.remove();
    else title.replaceWith(header);
    header.classList.add('md3ve-title');
    const actions = createElement('div', 'md3ve-actions');
    meta = createElement('div', 'md3ve-meta');
    const toggle = source.querySelector('.vrs-simulation-toggle');
    const scenario = top?.querySelector('.vrs-what-if');
    const updated = top?.querySelector('.vrs-simulation-updated');
    if (toggle) actions.append(toggle);
    if (scenario) actions.append(scenario);
    if (updated) meta.append(updated);
    header.append(createElement('h1', '', title.textContent.trim()), actions, meta);
  }
  if (description) {
    const info = createElement('details', 'md3ve-info');
    if (meta) meta.append(info);
    else description.replaceWith(info);
    info.append(createElement('summary', '', 'How this forecast works'), description);
  }
}

export function rebuildValveRankingEvent() {
  const columns = document.querySelector('.colCon');
  const source = columns?.querySelector('.contentCol .ranking');
  if (!source || document.getElementById('hltv-md3-ranking-root')) return;
  installRankingStyles();
  const style = createElement('style', '', styles);
  style.id = 'hltv-md3-vrs-event-styles';
  installUserscriptStyle(style);
  const root = createElement('main', 'md3ve');
  root.id = 'hltv-md3-ranking-root';
  const nav = buildRankingNavigation(source);
  if (nav) {
    root.append(nav);
    source.querySelector('.nav').remove();
  }
  arrangeHeading(source);
  const method = source.querySelector('.description-box');
  if (method) {
    const details = createElement('details', 'md3ve-info');
    const heading = method.querySelector('h1');
    details.append(createElement('summary', '', heading?.textContent.trim() || 'Valve ranking'));
    heading?.remove();
    method.replaceWith(details);
    details.append(method);
  }
  const simulation = source.querySelector('.vrs-simulation');
  if (simulation) decorateSimulation(simulation);
  for (const region of source.querySelectorAll('.valve-ranking-region')) decorateRegion(region);
  root.append(source);
  columns.classList.add('md3-ranking-mounted');
  columns.append(root);
}
