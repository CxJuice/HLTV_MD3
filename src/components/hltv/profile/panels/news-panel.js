import { createElement, component } from '../../../foundation/element.js';
import { nextComponentId } from '../../../foundation/id.js';
import { createCard } from '../../../containment/card.js';
import { createList } from '../../../collections/list.js';
import { createPillAction } from '../../../actions/button.js';
import { dataAnchor } from '../../../navigation/link.js';
import { installUserscriptStyle } from '../../../../core/styles.js';
import { safeProfileHref } from '../model.js';
import css from '../styles/news.css';

function buildProfileNewsPanel(source) {
  if (!document.getElementById('hltv-md3-profile-news-styles')) {
    const style = createElement('style'); style.id = 'hltv-md3-profile-news-styles'; style.textContent = css; installUserscriptStyle(style);
  }
  const content = component(createElement('div', 'md3p-panel-grid md3p-panel-news'), 'profile-news');
  const card = createCard({ className: 'md3p-data-card md3p-data-card-wide md3p-news-card' });
  const heading = source.querySelector('h2,.standard-headline:not(.subTab-newsYear)')?.textContent.trim() || 'News';
  const header = createElement('header', 'md3p-news-header');
  const count = createElement('span', 'md3p-news-count'); count.setAttribute('role', 'status');
  header.append(createElement('h3', 'md3p-data-heading', heading), count);
  const entries = [];
  let year = '';
  source.querySelectorAll('.subTab-newsYear,.subTab-newsArticle').forEach(node => {
    if (node.matches('.subTab-newsYear')) year = node.textContent.trim();
    else if (node.getAttribute('href')?.trim()) entries.push({ source: node, year });
  });
  const list = createElement('div', 'md3p-news-list'); card.append(header, list);
  let cursor = 0; let lastYear; let items;
  const appendBatch = () => {
    let firstLink;
    const end = Math.min(cursor + 40, entries.length);
    while (cursor < end) {
      const entry = entries[cursor++];
      if (!items || entry.year !== lastYear) {
        const group = createElement('section', 'md3p-news-group');
        const yearLabel = entry.year.match(/\b\d{4}\b/)?.[0] || entry.year;
        if (yearLabel) {
          const title = createElement('h4', 'md3p-news-group-title', yearLabel); title.id = nextComponentId('md3-news-year');
          group.setAttribute('aria-labelledby', title.id); group.append(title);
        }
        items = createList({ className: 'md3p-news-items', label: yearLabel ? yearLabel + ' news' : 'News articles' });
        group.append(items); list.append(group); lastYear = entry.year;
      }
      const article = entry.source;
      const link = dataAnchor(safeProfileHref(article.getAttribute('href')), 'md3p-news-row');
      if (article.title) link.title = article.title;
      if (article.target) { link.target = article.target; if (article.target === '_blank') link.rel = 'noopener noreferrer'; }
      const dateSource = article.querySelector('.subTab-newsDate');
      const date = createElement('time', 'md3p-news-date', dateSource?.textContent.trim() || '');
      const timestamp = Number(dateSource?.getAttribute('data-unix'));
      if (timestamp > 0 && Number.isFinite(timestamp) && !Number.isNaN(new Date(timestamp).getTime())) date.dateTime = new Date(timestamp).toISOString();
      const copy = article.cloneNode(true); copy.querySelector('.subTab-newsDate')?.remove();
      link.append(date, createElement('span', 'md3p-news-title', copy.textContent.trim()));
      const arrow = createElement('span', 'md3p-news-arrow', '›'); arrow.setAttribute('aria-hidden', 'true'); link.append(arrow);
      const item = createElement('li'); item.append(link); items.append(item); firstLink ||= link;
    }
    count.textContent = `${cursor.toLocaleString()} of ${entries.length.toLocaleString()} articles`;
    if (cursor < entries.length) {
      const more = createPillAction({ label: 'Show more news', className: 'md3p-more-button' });
      more.addEventListener('click', () => {
        const focused = document.activeElement === more || more.matches(':focus-within');
        more.remove(); const first = appendBatch(); if (focused) first?.focus();
      }, { once: true });
      card.append(more);
    }
    return firstLink;
  };
  appendBatch();
  if (!entries.length) list.append(createElement('p', 'md3p-empty', 'No news available.'));
  content.append(card); return content;
}
export { buildProfileNewsPanel };
