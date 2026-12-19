import { preservedTypeaheadPlaceholders } from '../../core/page-state.js';
import { createFilterGroup, createFilterOption, createFilterPanel } from './filters.js';

export function buildArchiveFilters(sidebar, subject) {
  if (!sidebar) return null;
  const panel = createFilterPanel({ tag: 'section', className: 'md3-archive-filters', label: 'Filter ' + subject });
  const recent = sidebar.querySelectorAll('a.sidebar-single-line-item[href^="/gallery/"]');
  if (recent.length) {
    const group = createFilterGroup({ title: 'Recent events' });
    const options = group.querySelector('.md3-filter-options');
    for (const link of recent) {
      options.append(createFilterOption({ href: link.getAttribute('href'), label: link.textContent.trim() }));
    }
    panel.append(group);
  }
  for (const header of sidebar.querySelectorAll('.filter-column-con > .filter-column-header')) {
    const section = header.nextElementSibling;
    const title = header.textContent.trim();
    if (!title || !section?.matches('.filter-column-content')) continue;
    const links = Array.from(section.querySelectorAll('a.sidebar-single-line-item[href]'));
    const search = section.querySelector('.search-typeahead:has(input[data-search-url])');
    if (!links.length && !search) continue;
    const selected = links.find(link => link.classList.contains('selected'));
    const group = createFilterGroup({
      title: selected ? title + ' · ' + selected.textContent.trim() : title,
      open: Boolean(search?.querySelector('.filter-event,.filter-player,.filter-team'))
    });
    const options = group.querySelector('.md3-filter-options');
    for (const link of links) {
      options.append(createFilterOption({
        href: link.getAttribute('href'), label: link.textContent.trim(), selected: link === selected
      }));
    }
    if (search) {
      // Keep the original typeahead, selected items and HLTV redirect listeners together.
      const placeholder = document.createComment('Original archive search');
      search.before(placeholder);
      preservedTypeaheadPlaceholders.set(search, placeholder);
      search.classList.add('md3p-preserved-typeahead');
      search.querySelector('input[data-search-url]:not([readonly])')?.setAttribute('aria-label', 'Search ' + subject + ' by ' + title.toLowerCase());
      for (const close of search.querySelectorAll('.filter-event-close,.filter-player-close,.filter-team-close')) {
        close.setAttribute('aria-label', 'Clear ' + title.toLowerCase() + ' filter');
      }
      options.append(search);
    }
    panel.append(group);
  }
  return panel.childElementCount ? panel : null;
}
