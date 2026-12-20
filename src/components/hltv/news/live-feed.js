import { createElement } from '../../foundation/element.js';
import { PageMutationObserver, pageListen, pageFrame } from '../../../core/resources.js';
import { location, pageHistory } from '../../../core/navigation.js';
import { resolveLiveEntry } from './live-entry-target.js';
import { renderArticleBlocks } from './blocks.js';

// Adopt the feed so native updates and per-entry controls retain their nodes.
function buildArticleLiveFeed(source, renderNode) {
  const feed = createElement('section', 'md3a-live-feed');
  feed.setAttribute('aria-label', 'Live updates');
  const overview = source.querySelector('.fragments-overview-wrapper');
  if (overview) {
    const index = createElement('details', 'md3a-live-overview');
    index.append(createElement('summary', '', 'Update index'));
    overview.classList.add('md3a-live-index');
    index.append(overview);
    feed.append(index);
  }
  source.classList.add('md3a-live-items');
  const normalized = new WeakSet();
  const entries = () => Array.from(source.children).filter(node => node.matches('.fragment'));
  const isHidden = node => node.hidden || node.classList.contains('hidden');
  const sync = () => {
    entries().forEach(entry => {
      entry.classList.add('md3a-live-entry');
      const heading = entry.querySelector('.fragment-headline-wrapper');
      if (heading) { heading.setAttribute('role', 'heading'); heading.setAttribute('aria-level', '2'); }
      const content = entry.querySelector('.fragment-content');
      if (!content || normalized.has(content)) return;
      normalized.add(content);
      const nodes = Array.from(content.childNodes).filter(node => !(node instanceof Element && node.matches('.headertext') && !node.textContent.trim()));
      const rendered = renderArticleBlocks(nodes, renderNode);
      content.replaceChildren(...rendered);
    });
    const remaining = entries().filter(isHidden).length;
    const more = source.querySelector('.fragments-read-more-wrapper');
    if (more) {
      more.hidden = remaining === 0;
      if (more !== source.lastElementChild) source.append(more);
    }
    const all = more?.querySelector('.fragtments-load-all');
    if (all && all.textContent !== `Load all (${remaining})`) all.textContent = `Load all (${remaining})`;
  };
  const reveal = all => {
    const pending = entries().filter(isHidden);
    (all ? pending : pending.slice(0, 10)).forEach(entry => { entry.hidden = false; entry.classList.remove('hidden'); });
    sync();
  };
  const scrollToEntry = entry => pageFrame(() => {
    if (entry.isConnected) entry.scrollIntoView({ block: 'start', behavior: 'instant' });
  });
  const revealHash = () => {
    if (!source.isConnected) return;
    const entry = resolveLiveEntry(entries(), location.hash);
    if (!entry) return;
    entry.hidden = false; entry.classList.remove('hidden'); sync(); scrollToEntry(entry);
  };
  for (const [selector, all] of [['.fragtments-load-more', false], ['.fragtments-load-all', true]]) {
    const button = source.querySelector(selector);
    if (button) pageListen(button, 'click', event => {
      event.preventDefault(); event.stopImmediatePropagation(); reveal(all);
    }, { capture: true });
  }
  // Make summary/index deep links work on fetched pages as well as native loads.
  pageListen(document, 'click', event => {
    if (!source.isConnected) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!link || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    let url;
    try { url = new URL(link.getAttribute('href'), location.href); } catch (_) { return; }
    if (url.origin !== location.origin || url.pathname !== location.pathname) return;
    const entry = resolveLiveEntry(entries(), url.hash);
    if (!entry) return;
    event.preventDefault(); event.stopImmediatePropagation();
    entry.hidden = false; entry.classList.remove('hidden'); sync();
    if (url.hash !== location.hash) pageHistory.pushState(window.history.state, '', url.href);
    scrollToEntry(entry);
  }, { capture: true });
  pageListen(window, 'hashchange', revealHash);
  sync();
  const target = resolveLiveEntry(entries(), location.hash);
  if (target) { target.hidden = false; target.classList.remove('hidden'); sync(); }
  feed.append(source);
  const observer = new PageMutationObserver(() => { if (source.isConnected) sync(); });
  observer.observe(source, { childList: true, subtree: true });
  if (target) {
    // The native initial hash scroll happens before the article is reparented.
    // Retry once the owned surface is ready, and after native load handlers.
    const ready = new PageMutationObserver(() => {
      if (document.documentElement.dataset.hltvMd3StartupPhase !== 'ready') return;
      ready.disconnect(); revealHash();
    });
    if (document.documentElement.dataset.hltvMd3StartupPhase === 'ready') scrollToEntry(target);
    else ready.observe(document.documentElement, { attributes: true, attributeFilter: ['data-hltv-md3-startup-phase'] });
    if (document.readyState !== 'complete') pageListen(window, 'load', revealHash, { once: true });
  }
  return feed;
}
export { buildArticleLiveFeed };
