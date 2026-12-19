import { createElement } from '../../foundation/element.js';
import { createCard } from '../../containment/card.js';
import { dataAnchor } from '../../navigation/link.js';
import { appendDataImage } from '../../media/image.js';
import { sourceImage } from '../../../data/source.js';
import { PageMutationObserver } from '../../../core/resources.js';
import { safeProfileHref } from './model.js';

const cleanups = new WeakMap();
const liveAttributes = node => Object.fromEntries(Array.from(node?.attributes || []).filter(attribute => attribute.name.startsWith('data-livescore-')).map(attribute => [attribute.name, attribute.value]));
function syncLiveAttributes(target, attributes) {
  Array.from(target.attributes).filter(attribute => attribute.name.startsWith('data-livescore-') && !(attribute.name in attributes)).forEach(attribute => target.removeAttribute(attribute.name));
  Object.entries(attributes).forEach(([name, value]) => { if (target.getAttribute(name) !== value) target.setAttribute(name, value); });
}
const score = (node, attribute) => {
  const value = (node?.textContent || '').trim() || node?.getAttribute(attribute) || '';
  return /^\d+$/.test(value) ? value : '—';
};
function readLiveMatch(source) {
  const link = source?.querySelector('.currently-playing-container[href]');
  const href = link ? safeProfileHref(link.getAttribute('href')) : '';
  const teams = Array.from(source?.querySelectorAll('.currently-playing-team') || []).slice(0, 2).map(team => ({
    name: team.querySelector('.currently-playing-teamname')?.textContent.trim() || '',
    image: sourceImage(team, 'img:not(.night-only)'),
    rounds: score(team.querySelector('[data-livescore-current-map-score]'), 'data-livescore-current-map-score'),
    maps: score(team.querySelector('[data-livescore-maps-won-for]'), 'data-livescore-maps-won-for'),
    roundAttributes: liveAttributes(team.querySelector('[data-livescore-current-map-score]')),
    mapAttributes: liveAttributes(team.querySelector('[data-livescore-maps-won-for]'))
  }));
  if (!href || teams.length !== 2 || teams.some(team => !team.name)) return null;
  const heading = source.querySelector('h2,h3')?.cloneNode(true);
  heading?.querySelector('.live-indicator')?.remove();
  return { href, teams, attributes: liveAttributes(source), title: heading?.textContent.trim() || 'Currently playing', action: source.querySelector('.currently-playing-watch')?.textContent.replace(/\s+/g, ' ').trim() || 'Watch match' };
}

function sourceHidden(source, root) {
  for (let node = source; node; node = node.parentElement) {
    if (node.hidden || node.classList.contains('hidden') || node.style.display === 'none' || node.style.visibility === 'hidden') return true;
    if (node === root) break;
  }
  return false;
}

function buildProfileLiveMatch(initialSource) {
  const initial = readLiveMatch(initialSource);
  if (!initial) return null;
  const sourceRoot = initialSource.closest('#infoBox') || initialSource.parentElement || initialSource;
  const singleMatchRoot = sourceRoot.querySelectorAll('.currently-playing-wrapper').length === 1;
  let source = initialSource;
  const card = createCard({ className: 'md3p-data-card md3p-data-card-wide md3p-live-match-card' });
  const header = createElement('header', 'md3p-live-header');
  const title = createElement('h3', 'md3p-data-heading');
  const badge = createElement('span', 'md3p-live-badge', 'LIVE');
  header.append(title, badge);
  const link = dataAnchor(initial.href, 'md3p-live-match-link');
  const board = createElement('div', 'md3p-live-scoreboard');
  const teamNodes = initial.teams.map(() => {
    const team = createElement('span', 'md3p-live-team');
    const logo = createElement('span', 'md3p-live-team-art');
    const name = createElement('strong', 'md3p-live-team-name');
    team.append(logo, name);
    return { team, logo, name, imageKey: '' };
  });
  const scores = createElement('span', 'md3p-live-scores');
  const roundLabel = createElement('span', 'md3p-live-score-label', 'Current map');
  const roundValues = createElement('span', 'md3p-live-rounds');
  const roundNodes = initial.teams.map(() => createElement('strong', 'md3p-live-round-score'));
  const separator = createElement('span', 'md3p-live-score-separator', ':');
  separator.setAttribute('aria-hidden', 'true');
  roundValues.append(roundNodes[0], separator, roundNodes[1]);
  const series = createElement('span', 'md3p-live-series');
  const seriesNodes = initial.teams.map(() => createElement('span', 'md3p-live-series-score'));
  series.append(document.createTextNode('Series '), seriesNodes[0], document.createTextNode(' : '), seriesNodes[1]);
  scores.append(roundLabel, roundValues, series);
  board.append(teamNodes[0].team, scores, teamNodes[1].team);
  const footer = createElement('span', 'md3p-live-footer');
  footer.append(createElement('span', 'md3p-live-caption', 'Live scores'));
  const action = createElement('span', 'md3p-live-action');
  footer.append(action);
  link.append(board, footer);
  card.append(header, link);
  let signature = '';
  let currentModel = initial;
  const sourceRounds = [];
  const sourceMaps = [];
  const sourceRoundAttributes = [];
  const sourceMapAttributes = [];
  const setText = (node, value) => { if (node.textContent !== value) node.textContent = value; };
  const syncVisible = () => {
    const rounds = roundNodes.map(node => score(node, 'data-livescore-current-map-score'));
    const maps = seriesNodes.map(node => score(node, 'data-livescore-maps-won-for'));
    roundNodes.forEach((node, index) => node.classList.toggle('is-leading', /^\d+$/.test(rounds[index]) && /^\d+$/.test(rounds[1 - index]) && Number(rounds[index]) > Number(rounds[1 - index])));
    series.hidden = maps.every(value => value === '—');
    const label = `${currentModel.teams[0].name} vs ${currentModel.teams[1].name}. Current map ${rounds[0]} to ${rounds[1]}.${series.hidden ? '' : ` Series ${maps[0]} to ${maps[1]}.`} ${currentModel.action}`;
    if (link.getAttribute('aria-label') !== label) link.setAttribute('aria-label', label);
  };
  const apply = model => {
    const next = JSON.stringify(model);
    if (next === signature) return;
    signature = next;
    currentModel = model;
    syncLiveAttributes(card, model.attributes);
    setText(title, model.title);
    setText(action, model.action + ' ↗');
    link.href = model.href;
    model.teams.forEach((team, index) => {
      const view = teamNodes[index];
      setText(view.name, team.name);
      const imageKey = JSON.stringify([team.image?.src, team.image?.lightSrc, team.image?.darkSrc]);
      if (view.imageKey !== imageKey) {
        view.logo.replaceChildren();
        appendDataImage(view.logo, team.image, 'md3p-live-team-logo', '', 'eager');
        view.imageKey = imageKey;
      }
      const roundAttributes = JSON.stringify(team.roundAttributes);
      const mapAttributes = JSON.stringify(team.mapAttributes);
      if (sourceRoundAttributes[index] !== roundAttributes) syncLiveAttributes(roundNodes[index], team.roundAttributes);
      if (sourceMapAttributes[index] !== mapAttributes) syncLiveAttributes(seriesNodes[index], team.mapAttributes);
      sourceRoundAttributes[index] = roundAttributes;
      sourceMapAttributes[index] = mapAttributes;
      // A visible counter may also be updated directly by HLTV's live engine.
      // Unrelated source changes must not overwrite that newer counter value.
      if (sourceRounds[index] !== team.rounds) setText(roundNodes[index], team.rounds);
      if (sourceMaps[index] !== team.maps) setText(seriesNodes[index], team.maps);
      sourceRounds[index] = team.rounds;
      sourceMaps[index] = team.maps;
    });
    syncVisible();
  };
  apply(initial);
  const observer = new PageMutationObserver(() => {
    if (!card.isConnected) { dispose(); return; }
    if (!sourceRoot.contains(source)) {
      const candidates = Array.from(sourceRoot.querySelectorAll('.currently-playing-wrapper'));
      source = candidates.find(item => item.getAttribute('data-livescore-match') === initialSource.getAttribute('data-livescore-match')) || (singleMatchRoot && candidates.length === 1 ? candidates[0] : null);
    }
    const hidden = !source || sourceHidden(source, sourceRoot);
    const model = hidden ? null : readLiveMatch(source);
    card.hidden = !model;
    if (model) apply(model);
  });
  const visibleObserver = new PageMutationObserver(syncVisible);
  visibleObserver.observe(roundValues, { subtree: true, childList: true, characterData: true });
  visibleObserver.observe(series, { subtree: true, childList: true, characterData: true });
  const dispose = () => { observer.disconnect(); visibleObserver.disconnect(); cleanups.delete(card); };
  cleanups.set(card, dispose);
  observer.observe(sourceRoot, {
    subtree: true, childList: true, characterData: true, attributes: true,
    attributeFilter: ['class', 'style', 'hidden', 'href', 'src', 'srcset', 'data-livescore-current-map-score', 'data-livescore-maps-won-for', 'data-livescore-team', 'data-livescore-match']
  });
  return card;
}

function disposeProfileLiveMatches(container) {
  container.querySelectorAll('.md3p-live-match-card').forEach(card => cleanups.get(card)?.());
}
export { buildProfileLiveMatch, disposeProfileLiveMatches };
