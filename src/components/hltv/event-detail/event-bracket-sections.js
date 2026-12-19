import { createElement } from '../../foundation/element.js';
import { createCard } from '../../containment/card.js';
import { PageMutationObserver, pageFrame } from '../../../core/resources.js';
import { eventSourceJson } from './event-source-json.js';
import { buildEventBracketCard } from './event-bracket-card.js';

function bracketSectionTitle(source, eventSource) {
  const legacyGroup = source.closest('.brackets-side-by-side');
  if (legacyGroup) {
    const heading = legacyGroup.previousElementSibling;
    return heading?.matches('.section-header,.standard-headline,h2,h3') ? heading.textContent.replace(/\s+/g, ' ').trim() : 'Group stage';
  }
  for (let current = source; current && current !== eventSource; current = current.parentElement) {
    for (let previous = current.previousElementSibling; previous; previous = previous.previousElementSibling) {
      if (previous.matches('.section-header')) return (previous.querySelector(":scope > span") || previous).textContent.replace(/\s+/g, ' ').trim();
    }
  }
  return /^group\s/i.test(eventSourceJson(source, 'data-slotted-bracket-json')?.name || '') ? 'Group stage' : 'Playoffs';
}
function buildEventBracketSections(eventSource) {
  const sections = new Map();
  for (const source of eventSource.querySelectorAll('.slotted-bracket-placeholder')) {
    let card = buildEventBracketCard(source);
    if (!card) continue;
    const title = bracketSectionTitle(source, eventSource);
    let section = sections.get(title);
    if (!section) {
      section = createCard({ tag: 'section', className: 'md3ed-card md3ed-bracket-card' });
      section.append(createElement('h2', 'md3ed-card-title', title)); sections.set(title, section);
    }
    section.append(card);
    let pending = false;
    const observer = new PageMutationObserver(() => {
      if (pending) return;
      pending = true;
      pageFrame(() => {
        pending = false;
        if (!card.isConnected) { observer.disconnect(); return; }
        const next = buildEventBracketCard(source);
        if (!next || next.outerHTML === card.outerHTML) return;
        const scrolls = new Map([...card.querySelectorAll('.md3ed-chart-scroll')].map(node => [node.getAttribute('aria-label'), node.scrollLeft]));
        const active = card.contains(document.activeElement) ? document.activeElement : null;
        const focusedHref = active?.closest('a[href]')?.getAttribute('href');
        const focusedChart = active?.classList.contains('md3ed-chart-scroll') ? active.getAttribute('aria-label') : null;
        card.replaceWith(next); card = next;
        card.querySelectorAll('.md3ed-chart-scroll').forEach(node => { node.scrollLeft = scrolls.get(node.getAttribute('aria-label')) || 0; });
        if (focusedHref) [...card.querySelectorAll('a[href]')].find(node => node.getAttribute('href') === focusedHref)?.focus({ preventScroll: true });
        else if (focusedChart) [...card.querySelectorAll('.md3ed-chart-scroll')].find(node => node.getAttribute('aria-label') === focusedChart)?.focus({ preventScroll: true });
      });
    });
    observer.observe(source, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['data-slotted-bracket-json'] });
  }
  return [...sections.values()];
}
export { buildEventBracketSections };
