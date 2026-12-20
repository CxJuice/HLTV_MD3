import { createElement } from '../../foundation/element.js';
import { sourceImage } from '../../../data/source.js';
import { appendDataImage } from '../../media/image.js';

// Both ranking feeds use flat divs. Infer row width from the column headers
// so the region column and future scoring categories stay in the right place.
export function buildArticleRanking(grid, renderNode) {
  const cells = Array.from(grid.children);
  const width = cells.findIndex(cell => !cell.matches('.newsitem-ranking-header'));
  if (width < 2 || cells.length % width || cells.slice(width).some(cell => cell.matches('.newsitem-ranking-header'))) return null;
  const table = createElement('table', 'md3a-ranking');
  const head = table.createTHead();
  const body = table.createTBody();
  for (let index = 0; index < cells.length; index += width) {
    const row = (index ? body : head).insertRow();
    for (const cell of cells.slice(index, index + width)) {
      const team = cell.matches('.newsitem-ranking-team,.newsitem-vrsranking-team');
      const target = createElement(!index || team ? 'th' : 'td');
      if (!index) target.scope = 'col';
      else if (team) target.scope = 'row';
      if (cell.title) target.title = cell.title;
      if (cell.matches('.bold,.highest')) target.classList.add('md3a-leading');
      if (cell.matches('.positive')) target.classList.add('md3a-rating-positive');
      if (cell.matches('.negative')) target.classList.add('md3a-rating-negative');
      const badge = team && sourceImage(cell, 'img.newsitem-ranking-team-logo', 24);
      if (badge) appendDataImage(target, badge, 'md3a-ranking-badge', '');
      for (const child of Array.from(cell.childNodes)) {
        if (badge && child.matches?.('img.newsitem-ranking-team-logo')) continue;
        const rendered = renderNode(child);
        if (rendered) target.append(rendered);
      }
      row.append(target);
    }
  }
  const scroller = wrapArticleTable(table);
  scroller.setAttribute('aria-label', grid.parentElement.querySelector('.newsitem-ranking-headline')?.textContent.trim() || 'Team ranking');
  return scroller;
}

function wrapArticleTable(table, { matchStats = false } = {}) {
  table.classList.add('md3a-table');
  const scroller = createElement('div', 'md3a-table-scroll' + (matchStats ? ' md3a-match-stats-scroll' : ''));
  scroller.setAttribute('role', 'region');
  scroller.setAttribute('aria-label', table.querySelector('caption')?.textContent.trim() || (matchStats ? 'Match statistics' : 'News table'));
  scroller.tabIndex = 0;
  scroller.append(table);
  return scroller;
}
export { wrapArticleTable };
