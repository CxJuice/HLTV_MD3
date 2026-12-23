import { materialControl } from '../foundation/material.js';
import { createElement } from '../foundation/element.js';
import { pageListen, pageTimeout, pageClearTimeout } from '../../core/resources.js';

export function createMenuSurface({ id, label, className = '' } = {}) {
  const menu = materialControl('md-menu', 'menu', { id, ariaLabel: label, className });
  menu.quick = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  menu.positioning = 'fixed';
  menu.hasOverflow = true;
  return menu;
}

export function createMenuItem({ label, href, className = '', onClick } = {}) {
  const item = materialControl('md-menu-item', 'menu-item', { className, onClick });
  if (href) item.href = href;
  const headline = createElement('span', '', label);
  headline.slot = 'headline';
  item.append(headline);
  return item;
}

export function createSubMenu({ label, className = '' } = {}) {
  const group = materialControl('md-sub-menu', 'sub-menu', { className });
  const item = createMenuItem({ label }); item.slot = 'item';
  const menu = createMenuSurface({ label }); menu.slot = 'menu'; menu.positioning = 'absolute';
  group.append(item, menu);
  return { group, menu };
}

export function bindMenuToggle({ trigger, menu, container, hover = false } = {}) {
  const host = container || menu;
  let leaveTimer;
  let openedByHover = false;
  menu.anchorElement = trigger;
  if (host.classList.contains('md3-mobile-more')) {
    menu.anchorCorner = 'start-end'; menu.menuCorner = 'end-end';
  }
  const close = (restoreFocus = false) => {
    pageClearTimeout(leaveTimer);
    menu.close(); trigger.setAttribute('aria-expanded', 'false');
    openedByHover = false;
    if (restoreFocus) trigger.focus();
  };
  const open = (last = false, { focus = true } = {}) => {
    pageClearTimeout(leaveTimer);
    menu.dispatchEvent(new CustomEvent('md3-menu-open', { bubbles: true, detail: { menu } }));
    menu.defaultFocus = focus ? (last ? 'last-item' : 'first-item') : 'none';
    menu.show(); trigger.setAttribute('aria-expanded', 'true');
    openedByHover = !focus;
  };
  trigger.setAttribute('aria-haspopup', 'menu');
  trigger.setAttribute('aria-controls', menu.id);
  trigger.setAttribute('aria-expanded', 'false');
  trigger.addEventListener('click', event => {
    event.stopPropagation();
    if (!menu.open) open();
    else if (openedByHover) { openedByHover = false; menu.defaultFocus = 'first-item'; menu.focus(); menu.activateNextItem(); }
    else close();
  });
  trigger.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault(); open(event.key === 'ArrowUp');
  });
  menu.addEventListener('closing', () => { trigger.setAttribute('aria-expanded', 'false'); openedByHover = false; });
  if (hover) {
    menu.stayOpenOnFocusout = true;
    host.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse' && !menu.open) open(false, { focus: false }); });
    host.addEventListener('pointerleave', event => {
      if (event.pointerType === 'mouse') leaveTimer = pageTimeout(() => { if (openedByHover || !host.contains(document.activeElement)) close(); }, 160);
    });
    host.addEventListener('focusout', event => {
      if (!host.contains(event.relatedTarget)) pageTimeout(() => {
        if (menu.open && !openedByHover && !host.contains(document.activeElement)) close();
      }, 0);
    });
  }
  pageListen(document, 'md3-menu-open', event => { if (event.detail.menu !== menu && menu.open) close(); });
  pageListen(window, 'click', event => {
    if (menu.open && event.composedPath().some(node => node instanceof HTMLAnchorElement && node.hasAttribute('href')) && event.composedPath().includes(menu)) close();
  }, { capture: true });
  return { open, close };
}
