import { createElement } from '../../foundation/element.js';
import { dataAnchor } from '../../navigation/link.js';
import { safeProfileHref } from './model.js';

function buildProfileCalendar(source) {
  const output = createElement('div', 'md3p-event-calendar');
  const title = source.querySelector('h2,h3')?.textContent.trim();
  if (title) output.append(createElement('h3', 'md3p-data-heading', title));
  const months = createElement('div', 'md3p-event-calendar-months');
  source.querySelectorAll('.travel-calendar-month').forEach(month => {
    const card = createElement('section', 'md3p-event-calendar-month');
    const name = month.querySelector('.travel-calendar-month-name')?.textContent.trim() || '';
    const year = month.querySelector('.travel-calendar-month-year')?.textContent.trim() || '';
    const label = [name, year].filter(Boolean).join(' ');
    card.append(createElement('h4', 'md3p-event-calendar-title', label));
    const days = createElement('div', 'md3p-event-calendar-days');
    month.querySelectorAll('.travel-calendar-weekday,.travel-calendar-day').forEach(day => {
      const tooltipId = day.getAttribute('data-tooltip-id');
      const tooltip = tooltipId ? document.getElementById(tooltipId) : null;
      const events = Array.from(tooltip?.querySelectorAll('a[href*="/events/"]') || []);
      const href = events[0]?.getAttribute('href');
      const cell = href ? dataAnchor(safeProfileHref(href), 'md3p-event-calendar-day') : createElement('span', 'md3p-event-calendar-day');
      const text = day.textContent.trim();
      cell.textContent = text;
      if (day.matches('.travel-calendar-weekday')) cell.classList.add('is-weekday');
      else if (day.matches('.padding') || !text) { cell.classList.add('is-empty'); cell.setAttribute('aria-hidden', 'true'); }
      else {
        const eventNames = [...new Set(events.map(event => event.textContent.trim()))].filter(Boolean);
        cell.setAttribute('aria-label', [label, text, ...eventNames].join(' · '));
        if (eventNames.length) cell.title = eventNames.join('\n');
        if (day.matches('.busy')) cell.classList.add('is-busy');
        if (day.matches('.today,[aria-current="date"]')) { cell.classList.add('is-today'); cell.setAttribute('aria-current', 'date'); }
      }
      days.append(cell);
    });
    card.append(days);
    months.append(card);
  });
  output.append(months);
  const note = Array.from(source.querySelectorAll('*')).find(node => !node.childElementCount && /^Each event is plotted/i.test(node.textContent.trim()));
  if (note) output.append(createElement('p', 'md3p-section-note', note.textContent.trim()));
  return months.childElementCount ? output : null;
}
export { buildProfileCalendar };
