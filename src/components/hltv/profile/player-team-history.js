import { createTimeline } from '../../collections/timeline.js';
import { createElement, component } from '../../foundation/element.js';
import { nextComponentId } from '../../foundation/id.js';
import { createTabs } from '../../navigation/tabs.js';
import { createTabPanel } from '../../navigation/tab-panel.js';
import { dataAnchor } from '../../navigation/link.js';
import { sourceImage } from '../../../data/source.js';
import { playerTeamHistory } from '../../../data/player-team-history.js';
import { appendDataImage } from '../../media/image.js';
import { renderProfileRankingLineChart } from './ranking-line-chart.js';
import { installUserscriptStyle } from '../../../core/styles.js';
import { safeProfileHref } from './model.js';
import css from './styles/player-team-history.css';

function buildPlayerTeamHistory(source) {
  const panelSource = source.closest('#teamsBox') || source;
  const model = playerTeamHistory(panelSource);
  if (!model.rows.length) return null;
  if (!document.getElementById('hltv-md3-career-styles')) {
    const style = createElement('style'); style.id = 'hltv-md3-career-styles'; style.textContent = css; installUserscriptStyle(style);
  }
  const output = component(createElement('div', 'md3p-career-history'), 'player-team-history');
  const panels = [];
  const identities = model.rows.map(item => {
    const identity = item.href ? dataAnchor(safeProfileHref(item.href), 'md3p-career-team', '') : createElement('span', 'md3p-career-team');
    const dark = document.documentElement.dataset.hltvMd3Theme === 'dark';
    const imageNode = item.imageSource?.querySelector(dark ? 'img.night-only' : 'img.day-only') || item.imageSource?.querySelector('img:not(.night-only):not(.day-only)') || item.imageSource?.querySelector('img');
    const image = sourceImage(imageNode, null, 40);
    if (image) appendDataImage(identity, image, 'md3p-career-logo', '');
    identity.append(createElement('span', '', item.name));
    return { ...item, identity, description: item.label, label: item.name, segments: item.segments.map(period => ({
      start: (period.start - model.start) / (model.end - model.start) * 100,
      end: (period.end - model.start) / (model.end - model.start) * 100,
      label: [item.name, period.label, ({ active: 'Active', benched: 'Benched', coach: 'Coach', 'stand-in': 'Stand-in' })[period.status]].filter(Boolean).join(' · '), status: period.status
    })) };
  });
  const statuses = new Set(identities.flatMap(item => item.segments.map(period => period.status)));
  const timeline = createTimeline({ label: 'Team career timeline', ticks: model.ticks, rows: identities,
    legend: [{ status: 'active', label: 'Active' }, { status: 'benched', label: 'Benched' }, { status: 'coach', label: 'Coach' }, { status: 'stand-in', label: 'Stand-in' }].filter(item => statuses.has(item.status)) });
  const id = nextComponentId('md3-career');
  const teams = createTabPanel({ id: id + '-teams', tabId: id + '-teams-tab', className: 'md3p-career-view' }); teams.append(timeline); panels.push(teams);
  const items = [{ label: 'Teams', value: 'teams', panel: teams.id, id: id + '-teams-tab' }];
  const graph = source.querySelector('[data-chartjs-config]') || panelSource.querySelector('[data-chartjs-config]');
  const raw = graph?.getAttribute('data-chartjs-config');
  let chart;
  if (raw && raw.length <= 4 * 1024 * 1024) {
    try { const config = JSON.parse(raw); if (config.type === 'line') chart = renderProfileRankingLineChart(config, { datasetLabels: true, dataTable: true, label: 'Player team ranking history' }); } catch (_) {}
  }
  if (chart || graph || panelSource.querySelector('.ranking-info')) {
    const ranking = createTabPanel({ id: id + '-ranking', tabId: id + '-ranking-tab', className: 'md3p-career-view', hidden: true });
    const stats = createElement('div', 'md3p-career-metrics');
    for (const node of panelSource.querySelectorAll('.ranking-info > .flex-col')) {
      const label = node.querySelector('.sub-title')?.textContent.trim(); const value = node.querySelector('.value')?.textContent.trim();
      if (!label || !value) continue;
      const metric = createElement('div', 'md3p-career-metric'); metric.append(createElement('span', '', label), createElement('strong', '', value)); stats.append(metric);
    }
    const unavailable = createElement('p', 'md3-timeline-detail', 'Ranking data is unavailable.');
    unavailable.setAttribute('role', 'status');
    ranking.append(stats, chart || unavailable); panels.push(ranking);
    items.push({ label: 'Rankings', value: 'ranking', panel: ranking.id, id: id + '-ranking-tab' });
  }
  if (items.length > 1) {
    const tabs = createTabs({ label: 'Team career views', items, className: 'md3p-career-tabs', onSelect: (_, index) => panels.forEach((panel, i) => { panel.hidden = i !== index; }) });
    output.append(tabs);
  }
  output.append(...panels);
  return output;
}
export { buildPlayerTeamHistory };
