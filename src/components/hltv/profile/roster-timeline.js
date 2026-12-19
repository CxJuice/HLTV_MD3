import { createElement } from "../../foundation/element.js";
import { createTimeline } from '../../collections/timeline.js';
import { safeProfileHref } from "./model.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
function buildProfileRosterTimeline(source) {
  const names = Array.from(source.querySelectorAll(".player-timeline-names > .player-timeline-name"));
  const timeline = source.querySelector(".player-timeline-timeline");
  const periodRows = Array.from(timeline?.children || []).filter(child => child.matches(".timeline-player-period-wrapper"));
  if (!names.length || !timeline) return null;
  const ticks = Array.from(source.querySelectorAll(".player-timeline-year-labels > .timeline-month-label,.player-timeline-year-labels > .timeline-year-label")).map(node => {
    const visible = Array.from(node.querySelectorAll('span')).find(label => getComputedStyle(label).display !== 'none');
    return { label: (visible?.textContent || node.textContent).replace(/\s+/g, ' ').trim(), position: Number.parseFloat(node.style.left) };
  }).filter(tick => tick.label && Number.isFinite(tick.position));
  const rows = [];
  names.forEach((sourceName, index) => {
    const link = sourceName.querySelector('a[href*="/player/"]'); const href = safeProfileHref(link?.getAttribute('href'));
    if (!link || !href) return;
    const name = link.textContent.replace(/\s+/g, ' ').trim();
    const identity = createElement('span', 'md3-timeline-label');
    const flag = sourceImage(link, '.flag', 32);
    if (flag) appendDataImage(identity, flag, 'md3-timeline-flag', flag.alt || '');
    identity.append(dataAnchor(href, '', name));
    const segments = Array.from(periodRows[index]?.children || []).filter(node => node.matches('.timeline-player-period')).map(period => {
      const start = Number.parseFloat(period.style.left); const width = Number.parseFloat(period.style.width);
      const tooltipId = period.getAttribute('data-tooltip-id'); const tooltip = tooltipId ? source.querySelector('#' + CSS.escape(tooltipId)) : null;
      const status = period.classList.contains('player-coach') ? 'coach' : period.classList.contains('player-benched') ? 'benched' : 'active';
      const stats = Array.from(tooltip?.querySelectorAll('.stat-row') || []).map(row => {
        const label = row.querySelector('.stat-name')?.textContent.trim(); const value = row.querySelector('.stat-value')?.textContent.trim();
        return label && label !== '-' && value ? label + ': ' + value : '';
      }).filter(Boolean);
      return { start, end: start + width, status, label: [name, status === 'coach' ? 'Coach' : status === 'benched' ? 'Benched' : 'Active', ...stats].join(' · ') };
    });
    rows.push({ label: name, identity, segments });
  });
  return createTimeline({ label: 'Roster timeline', ticks, rows, legend: [{ status: 'active', label: 'Active' }, { status: 'benched', label: 'Benched' }, { status: 'coach', label: 'Coach' }] });
}
export { buildProfileRosterTimeline };
