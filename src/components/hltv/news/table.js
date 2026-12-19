import { createElement } from '../../foundation/element.js';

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
