import { component, createElement } from '../foundation/element.js';
import { installUserscriptStyle } from '../../core/styles.js';
import css from './timeline.css';

function createTimeline({ label = 'Timeline', ticks = [], rows = [], legend = [] } = {}) {
  if (!document.getElementById('hltv-md3-timeline-styles')) {
    const style = createElement('style'); style.id = 'hltv-md3-timeline-styles'; style.textContent = css;
    installUserscriptStyle(style);
  }
  const root = component(createElement('div', 'md3-timeline'), 'timeline');
  const viewport = createElement('div', 'md3-timeline-viewport');
  viewport.tabIndex = 0; viewport.setAttribute('role', 'region'); viewport.setAttribute('aria-label', label + ' — scroll horizontally');
  const body = createElement('div', 'md3-timeline-body');
  body.style.minWidth = Math.max(620, Math.min(2400, ticks.length * 46 + 180)) + 'px';
  const axis = createElement('div', 'md3-timeline-axis'); axis.setAttribute('aria-hidden', 'true');
  axis.append(createElement('span'));
  const scale = createElement('div', 'md3-timeline-scale');
  for (const tick of ticks) {
    if (!Number.isFinite(tick.position)) continue;
    const node = createElement('span', 'md3-timeline-tick', tick.label);
    node.style.left = Math.max(0, Math.min(100, tick.position)) + '%';
    if (tick.position >= 99) node.classList.add('is-end');
    scale.append(node);
  }
  axis.append(scale); if (ticks.length) body.append(axis);
  const detail = createElement('p', 'md3-timeline-detail');
  detail.setAttribute('role', 'status'); detail.setAttribute('aria-live', 'polite');
  for (const item of rows) {
    const row = createElement('div', 'md3-timeline-row');
    const identity = createElement('div', 'md3-timeline-identity');
    identity.append(item.identity || createElement('span', '', item.label));
    if (item.description) identity.append(createElement('span', 'md3-timeline-period', item.description));
    const track = createElement('div', 'md3-timeline-track');
    track.setAttribute('aria-label', item.label || 'Periods');
    for (const period of item.segments || []) {
      if (!Number.isFinite(period.start) || !Number.isFinite(period.end) || period.end <= period.start || period.end <= 0 || period.start >= 100) continue;
      const start = Math.max(0, period.start); const end = Math.min(100, period.end);
      const segment = createElement('span', 'md3-timeline-segment');
      segment.style.left = start + '%'; segment.style.width = (end - start) + '%';
      segment.dataset.status = period.status || 'active'; segment.tabIndex = 0;
      segment.setAttribute('role', 'img'); segment.setAttribute('aria-label', period.label || item.label); segment.title = period.label || item.label;
      const describe = () => { detail.textContent = segment.title; };
      segment.addEventListener('focus', describe); segment.addEventListener('pointerenter', describe);
      track.append(segment); if (!detail.textContent) detail.textContent = segment.title;
    }
    if (!track.childElementCount) track.append(createElement('span', 'md3-timeline-unavailable', 'Period unavailable'));
    row.append(identity, track); body.append(row);
  }
  viewport.append(body); root.append(viewport);
  if (legend.length) {
    const key = createElement('div', 'md3-timeline-legend');
    for (const item of legend) {
      const entry = createElement('span', 'md3-timeline-key'); const swatch = createElement('i', 'md3-timeline-swatch');
      swatch.dataset.status = item.status; swatch.setAttribute('aria-hidden', 'true'); entry.append(swatch, createElement('span', '', item.label)); key.append(entry);
    }
    root.append(key);
  }
  if (detail.textContent) root.append(detail);
  return root;
}
export { createTimeline };
