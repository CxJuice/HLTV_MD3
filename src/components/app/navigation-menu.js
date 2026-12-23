import { easing, playMotion } from '../foundation/motion.js';
import { createElement } from '../foundation/element.js';
import { createNativeButton } from '../actions/native-button.js';
import { createMenuSurface, createMenuItem, createSubMenu, bindMenuToggle } from '../navigation/menu.js';
import { createButton } from '../actions/button.js';
import { pageListen, pageTimeout, pageClearTimeout } from '../../core/resources.js';

function navigationItems(group) {
  if (!group.href || group.items.some(item => item.href === group.href)) return group.items;
  return [{ label: group.label + ' overview', href: group.href }, ...group.items];
}
function appendNavigationItems(container, items, currentUrl) {
  items.forEach(item => {
    const link = createMenuItem({ label: item.label, href: item.href, className: 'md3-material-menu-item' });
    // Material menu items expose their destination as a property, not always an attribute.
    if (/^Betting\b|^Casino Hub$|^Compare odds$/i.test(item.label) || /\/(betting|apostas|casino-hub)(?:[/?#]|$)/i.test(item.href)) link.setAttribute('data-md3-betting', '');
    if (new URL(item.href, currentUrl).href === currentUrl) {
      link.setAttribute('aria-current', 'page');
      link.selected = true;
    }
    container.append(link);
  });
}
export function createPanelLink(item) {
  const link = createButton({ variant: 'text', href: item.href, className: 'md3-nav-panel-link' });
  // Give short labels the same start edge inside Material's centered button.
  link.append(createElement('span', 'md3-nav-more-label', item.label));
  return link;
}
function createHeaderMenu(group, key, currentUrl) {
  const host = createElement('div', 'md3-nav-group');
  host.dataset.navKey = key;
  const trigger = createNativeButton({ className: 'md3-nav-link md3-nav-menu-trigger', label: group.label });
  trigger.dataset.navKey = key;
  trigger.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7.41 8.59 4.59 4.58 4.59-4.58L18 10l-6 6-6-6z"/></svg>');
  const menu = createElement('div', 'md3-nav-panel');
  menu.id = 'hltv-md3-' + key + '-menu';
  menu.hidden = true;
  menu.setAttribute('aria-label', group.label + ' destinations');
  const inner = createElement('div', 'md3-nav-panel-inner');
  const heading = createElement('div', 'md3-nav-panel-heading', group.label);
  const links = createElement('nav', 'md3-nav-panel-links');
  links.setAttribute('aria-label', group.label + ' destinations');
  navigationItems(group).forEach(item => {
    const link = createPanelLink(item);
    if (new URL(item.href, currentUrl).href === currentUrl) link.setAttribute('aria-current', 'page');
    links.append(link);
  });
  inner.append(heading, links); menu.append(inner); host.append(trigger, menu);
  let timer;
  let openedByHover = false;
  const close = (restoreFocus = false) => {
    pageClearTimeout(timer);
    if (trigger.getAttribute('aria-expanded') !== 'true') return;
    openedByHover = false;
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus) trigger.focus();
    menu.inert = true;
    if (menu.hidden) return;
    const from = getComputedStyle(menu);
    playMotion(menu, [
      { opacity: from.opacity, translate: from.translate },
      { opacity: 0, translate: '0 -8px' }
    ], 150, easing.exit, () => { menu.hidden = true; });
  };
  const open = (hovered = false) => {
    pageClearTimeout(timer);
    if (trigger.getAttribute('aria-expanded') === 'true') return;
    const from = menu.hidden ? null : getComputedStyle(menu);
    const first = { opacity: from?.opacity ?? 0, translate: from?.translate ?? '0 -12px' };
    openedByHover = hovered;
    document.dispatchEvent(new CustomEvent('md3-menu-open', { detail: { menu } }));
    menu.inert = false;
    menu.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    playMotion(menu, [first, { opacity: 1, translate: '0 0' }], 250, easing.emphasizedEnter);
  };
  // This panel is a disclosure containing navigation links, not an ARIA menu.
  trigger.setAttribute('aria-controls', menu.id); trigger.setAttribute('aria-expanded', 'false');
  const destinations = () => Array.from(links.querySelectorAll('.md3-nav-panel-link')).filter(link =>
    !link.disabled && link.getClientRects().length
  );
  trigger.addEventListener('click', () => {
    if (trigger.getAttribute('aria-expanded') !== 'true') open();
    else if (openedByHover) openedByHover = false;
    else return close();
    destinations()[0]?.focus();
  });
  trigger.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    open();
    destinations().at(event.key === 'ArrowUp' ? -1 : 0)?.focus();
  });
  links.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const items = destinations();
    const index = items.indexOf(event.target.closest('.md3-nav-panel-link'));
    if (index < 0) return;
    event.preventDefault();
    const step = event.key === 'ArrowUp' ? -1 : 1;
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 : (index + step + items.length) % items.length;
    items[next].focus();
  });
  host.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { pageClearTimeout(timer); if (trigger.getAttribute('aria-expanded') !== 'true') open(true); } });
  host.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse') timer = pageTimeout(() => {
      if (openedByHover || !links.contains(document.activeElement)) close();
    }, 180);
  });
  host.addEventListener('focusout', event => {
    if (event.relatedTarget && !host.contains(event.relatedTarget)) close();
  });
  pageListen(window, 'click', event => {
    if (event.composedPath().includes(links) && event.target.closest('.md3-nav-panel-link')) close();
  }, true);
  pageListen(document, 'md3-menu-open', event => { if (event.detail.menu !== menu) close(); });
  pageListen(document, 'click', event => { if (!host.contains(event.target)) close(); });
  pageListen(document, 'keydown', event => { if (event.key === 'Escape' && trigger.getAttribute('aria-expanded') === 'true') close(true); });
  const controller = { open, close };
  return { host, trigger, menu, links, controller };
}
function appendNavigationGroup(container, group, currentUrl, className = '') {
  if (!group.items.length) {
    appendNavigationItems(container, [group], currentUrl);
    if (className) container.lastElementChild.classList.add(className);
    return;
  }
  const { group: section, menu } = createSubMenu({ label: group.label, className });
  if (/^(betting|casino hub)$/i.test(group.label)) section.setAttribute("data-md3-betting", "");
  appendNavigationItems(menu, navigationItems(group), currentUrl);
  container.append(section);
}
export { createHeaderMenu, appendNavigationGroup };
