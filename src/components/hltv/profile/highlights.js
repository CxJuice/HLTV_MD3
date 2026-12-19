import { createElement } from '../../foundation/element.js';
import { createCard } from '../../containment/card.js';
import { dataAnchor } from '../../navigation/link.js';
import { appendDataImage } from '../../media/image.js';
import { sourceImage } from '../../../data/source.js';
import { safeProfileHref } from './model.js';

function buildProfileHighlights(source) {
  const recent = source.matches('.last-5-matches');
  const grid = createElement('div', recent ? 'md3p-form-grid' : 'md3p-highlight-grid');
  source.querySelectorAll(':scope > .highlighted-stat').forEach(item => {
    if (recent) {
      const sourceHref = item.getAttribute('href');
      const href = sourceHref ? safeProfileHref(sourceHref) : '';
      const name = item.querySelector('.highlighted-team-name')?.textContent.trim() || '';
      const statusSource = item.querySelector('.highlighted-match-status');
      const status = statusSource?.textContent.trim() || '';
      if (!href || !name) return;
      const card = dataAnchor(href, 'md3p-form-card');
      card.setAttribute('aria-label', [name, status].filter(Boolean).join(': '));
      appendDataImage(card, sourceImage(item), 'md3p-form-logo', '');
      card.append(createElement('strong', 'md3p-form-name', name));
      const badge = createElement('span', 'md3p-form-result', status);
      if (statusSource?.matches('.match-won')) badge.classList.add('is-win');
      if (statusSource?.matches('.match-lost')) badge.classList.add('is-loss');
      card.append(badge);
      grid.append(card);
    } else {
      const value = item.querySelector('.stat')?.textContent.trim();
      const label = item.querySelector('.description')?.textContent.trim();
      if (!value || !label) return;
      const card = createCard({ tag: 'article', className: 'md3p-highlight-card', variant: 'filled' });
      card.append(createElement('span', 'md3p-highlight-label', label), createElement('strong', 'md3p-highlight-value', value));
      const period = item.querySelector('.stat-timespan')?.textContent.trim();
      if (period) card.append(createElement('span', 'md3p-highlight-period', period));
      grid.append(card);
    }
  });
  return grid.childElementCount ? grid : null;
}
export { buildProfileHighlights };
