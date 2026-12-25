import { createElement } from '../../foundation/element.js';
import { createSvgElement } from '../../foundation/svg.js';
import { appendDataImage } from '../../media/image.js';
import { sourceImage, sourceText } from '../../../data/source.js';

export function buildMajorAttendance(source) {
  const events = Array.from(source.querySelectorAll('.majorPageEventAttended'));
  if (!events.length) return null;
  const card = createElement('section', 'md3-major-attendance');
  card.append(createElement('h3', '', sourceText(source, ['h2']) || 'Majors attended'));
  const more = createElement('details');
  more.append(createElement('summary', '', 'Show all majors attended'));
  events.forEach((event, index) => {
    const row = createElement('div', 'md3-major-placement');
    const logo = createElement('span');
    appendDataImage(logo, sourceImage(event, 'img', 48), 'md3-major-event-icon', '');
    row.append(logo, createElement('span', '', sourceText(event, ['.majorPageEventNameContainer'])),
      createElement('strong', '', sourceText(event, ['.majorPageEventPlacementContainer'])));
    (index < 3 ? card : more).append(row);
  });
  if (events.length > 3) {
    more.addEventListener('toggle', () => {
      more.firstElementChild.textContent = more.open ? 'Show fewer majors' : 'Show all majors attended';
    });
    card.append(more);
  }
  return card;
}

export function buildMajorProgression(source) {
  const raw = source.querySelector('[data-chartjs-config]')?.getAttribute('data-chartjs-config');
  if (!raw) return null;
  let config;
  try { config = JSON.parse(raw); } catch { return null; }
  const labels = config.data?.labels;
  const ranks = config.data?.datasets?.[0]?.data;
  if (!Array.isArray(labels) || !Array.isArray(ranks) || !labels.length || labels.length !== ranks.length) return null;
  const lines = Array.isArray(config.addOns) ? config.addOns : [];
  const cutoff = lines.find(item => item.direction === 'Horizontal')?.value;
  const invite = lines.find(item => item.direction === 'Vertical')?.value;
  const valid = rank => Number.isFinite(rank) && rank > 0;
  if (!ranks.some(valid)) return null;
  const worst = Math.max(2, ...ranks.filter(valid), valid(cutoff) ? cutoff : 1);
  const y = rank => 10 + 80 * (rank - 1) / (worst - 1);
  const x = index => 100 * (index + 0.5) / ranks.length;
  const figure = createElement('figure', 'md3-major-vrs');
  const title = createElement('figcaption', '', 'VRS Progression');
  const region = sourceText(source, ['.region']);
  if (region) title.append(createElement('span', 'md3-region-label', region));
  const legend = createElement('div', 'md3-major-vrs-legend');
  const plot = createElement('div', 'md3-major-plot');
  const svg = createSvgElement('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  plot.append(svg);
  const line = (x1, y1, x2, y2, name) => svg.append(createSvgElement('line', {
    x1, y1, x2, y2, class: name, 'vector-effect': 'non-scaling-stroke'
  }));
  if (valid(cutoff)) {
    line(0, y(cutoff), 100, y(cutoff), 'cutoff');
    legend.append(createElement('span', 'cutoff', 'Invitation cutoff #' + cutoff));
  }
  if (Number.isInteger(invite) && labels[invite]) {
    line(x(invite), 0, x(invite), 100, 'invitation');
    legend.append(createElement('span', 'invitation', 'Invitation date · ' + labels[invite]));
  }
  const dates = createElement('div', 'md3-major-dates');
  const output = createElement('output', 'md3-major-reading');
  const points = [];
  const select = index => {
    const rank = ranks[index];
    output.textContent = labels[index] + ' · ' + (valid(rank) ? 'Rank #' + rank : 'Unranked');
    Array.from(dates.children).forEach((node, i) => node.setAttribute('aria-pressed', String(i === index)));
    points.forEach((dot, i) => dot.classList.toggle('is-selected', i === index));
  };
  ranks.forEach((rank, i) => {
    if (valid(rank)) {
      // Leave a gap for months without a rank, including the start of a new lineup.
      if (valid(ranks[i - 1])) line(x(i - 1), y(ranks[i - 1]), x(i), y(rank), 'trend');
      const dot = createElement('span', 'md3-major-point');
      dot.style.left = x(i) + '%';
      dot.style.top = y(rank) + '%';
      plot.append(dot);
      points[i] = dot;
    }
    const button = createElement('button', '', String(labels[i]).slice(0, 3));
    button.type = 'button';
    button.setAttribute('aria-label', labels[i] + ', ' + (valid(rank) ? 'rank ' + rank : 'unranked'));
    button.append(createElement('strong', '', valid(rank) ? '#' + rank : '—'));
    button.addEventListener('click', () => select(i));
    dates.append(button);
  });
  select(ranks.length - 1);
  figure.append(title, legend, plot, dates, output);
  return figure;
}
