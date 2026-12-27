import { createElement } from '../../foundation/element.js';
import { createTabTrigger } from '../../navigation/tab-trigger.js';
import { createStatus } from '../../communication/status.js';
import { buildOngoingEventCard } from './ongoing-event-card.js';
import { sourceText } from '../../../data/source.js';
import { pageListen } from '../../../core/resources.js';
import { location, pageHistory } from '../../../core/navigation.js';

function buildOngoingEventsSection(source) {
  const panels = Array.from(source.querySelectorAll('.tab-content-holder > .tab-content'));
  const nativeTabs = Array.from(source.querySelectorAll('.tab-holder > .tab'));
  const tabs = nativeTabs.length ? nativeTabs : panels.map(panel => {
    const tab = createElement('span', '', panel.id || 'All'); tab.dataset.contentId = panel.id; return tab;
  });
  if (!panels.length) return null;
  const section = createElement('section', 'md3e-section md3e-ongoing-section');
  const header = createElement('header', 'md3e-section-header');
  header.append(createElement('h1', 'md3e-page-title', sourceText(source, ['.event-status-headline']) || 'Ongoing events'));
  const tablist = createElement('div', 'md3e-tabs'); tablist.setAttribute('role', 'tablist');
  tablist.setAttribute('aria-label', 'Ongoing event categories');
  const cards = createElement('div', 'md3e-ongoing-grid');
  cards.id = 'hltv-md3-ongoing-events-panel'; cards.setAttribute('role', 'tabpanel');
  const keys = tabs.map((tab, index) => tab.dataset.contentId || panels[index]?.id || String(index));
  let selected = -1;
  const select = (index, updateHash = false) => {
    const panel = panels[index]; if (!panel) return;
    const buttons = Array.from(tablist.children);
    buttons.forEach((button, i) => {
      button.classList.toggle('is-active', i === index);
      button.setAttribute('aria-selected', String(i === index)); button.tabIndex = i === index ? 0 : -1;
    });
    cards.setAttribute('aria-labelledby', buttons[index].id);
    if (selected !== index) {
      selected = index;
      cards.replaceChildren(...Array.from(panel.querySelectorAll('a.ongoing-event')).map(buildOngoingEventCard).filter(Boolean));
      if (!cards.childElementCount) cards.append(createStatus({ tag: 'p', className: 'md3e-empty', label: 'No ongoing events.', kind: 'status' }));
    }
    const hash = '#tab-' + keys[index];
    if (updateHash && location.hash !== hash) pageHistory.pushState(null, '', hash);
  };
  tabs.forEach((tab, index) => {
    const button = createTabTrigger({ className: 'md3e-tab', label: tab.textContent.trim() });
    button.id = 'hltv-md3-events-tab-' + index; button.setAttribute('role', 'tab');
    button.setAttribute('aria-controls', cards.id);
    pageListen(button, 'click', () => select(index, true)); tablist.append(button);
  });
  pageListen(tablist, 'keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1 : (selected + (event.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length;
    select(index, true); tablist.children[index].focus();
  });
  const hashIndex = () => keys.findIndex(key => '#tab-' + key === location.hash);
  const initial = Math.max(0, tabs.findIndex(tab => tab.classList.contains('active')));
  pageListen(window, 'hashchange', () => {
    const index = location.hash ? hashIndex() : initial;
    if (index < 0) return;
    const focused = tablist.contains(document.activeElement);
    select(index);
    if (focused) tablist.children[index].focus({ preventScroll: true });
  });
  select(hashIndex() >= 0 ? hashIndex() : initial);
  header.append(tablist); section.append(header, cards);
  return section;
}
export { buildOngoingEventsSection };
