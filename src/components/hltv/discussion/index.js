import { createElement } from '../../foundation/element.js';
import { createCard } from '../../containment/card.js';
import { createPillAction, createButton } from '../../actions/button.js';
import { createStatus } from '../../communication/status.js';
import { PageMutationObserver, pageListen, pageFrame, pageCancelFrame } from '../../../core/resources.js';
import { location, pageHistory } from '../../../core/navigation.js';
import { decorateDiscussionPost } from './post.js';
import { buildDiscussionThreads } from './threads.js';
import { arrangeDiscussionConversations } from './conversations.js';
import { hideDiscussionPlacements } from './placements.js';
import { attachDiscussionDisclosure } from './disclosure.js';
import { installUserscriptStyle } from '../../../core/styles.js';
import css from './styles.css';

const sources = new WeakMap();
const disposers = new WeakMap();
function buildDiscussion(source, { id = 'hltv-md3-discussion', title = 'Discussion', titleId = id + '-title', className = '', batchSize = 40 } = {}) {
  if (!source) return null;
  if (sources.has(source)) return sources.get(source);
  const style = createElement('style');
  style.id = 'hltv-md3-discussion-styles'; style.textContent = css;
  installUserscriptStyle(style);
  const section = createCard({ className: ('md3-discussion ' + className).trim() });
  section.id = id;
  section.setAttribute('aria-labelledby', titleId);
  const header = createElement('header', 'md3-discussion-header');
  const heading = createElement('h2', 'md3-discussion-title', title); heading.id = titleId;
  const count = createElement('span', 'md3-discussion-count');
  header.append(heading, count);
  const controls = createElement('div', 'md3-discussion-controls');
  const status = createStatus({ className: 'md3-discussion-status' });
  const more = createPillAction({ label: `Show ${batchSize} more`, compact: true });
  const all = createPillAction({ label: 'Show all comments', compact: true });
  controls.append(status, more, all);
  const empty = createStatus({ className: 'md3-discussion-empty', label: 'No comments available yet.' });
  source.classList.add('md3-discussion-source');
  section.append(header, source, empty, controls);
  let posts = [];
  let limit = batchSize;
  let showAll = false;
  let resolvedHash = null;
  let threads = buildDiscussionThreads([]);
  const collapsed = new Set();
  const nativeFolds = new WeakSet();
  const order = new WeakMap();
  const decorated = new WeakSet();
  // Keep post IDs, thread order and native add/remove/hide operations live.
  // Detached contents retain their listeners and cost no translation passes.
  const deferred = new WeakMap();
  const mountPost = post => {
    const contents = deferred.get(post);
    if (!contents) return;
    if (!post.querySelector('.forum-middle')) post.prepend(contents);
    deferred.delete(post);
    post.removeAttribute('data-md3-discussion-pending');
  };
  const changedPosts = new Set();
  let nextOrder = 0;
  let refreshFrame = 0;
  let refreshing = false;
  const cleanups = [];
  const openDiscussion = attachDiscussionDisclosure(section, cleanups);
  const scheduleRefresh = () => {
    if (refreshFrame) return;
    refreshFrame = pageFrame(() => {
      refreshFrame = 0;
      refresh();
    });
  };
  const collectChanges = records => {
    let changed = false;
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (!target || record.attributeName === 'style' && !target.matches('.forum,.threading')) continue;
      // Translating a generated reply count is not a change to the thread.
      // Rebuilding it would write the English label back on every frame.
      if (target.closest('.md3-discussion-thread-toggle, .md3-discussion-quote-text')) continue;
      const post = target.closest('.post[id]');
      if (post) changedPosts.add(post);
      changed = true;
    }
    if (changed) scheduleRefresh();
  };
  const observer = new PageMutationObserver(collectChanges);
  const observe = () => observer.observe(source, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'style', 'hidden', 'href', 'id', 'data-plus-count', 'data-threading-reply-parent'] });
  const applyLimit = () => {
    if (!refreshing) {
      collectChanges(observer.takeRecords());
      observer.pause();
    }
    try {
      const folded = new Set();
      collapsed.forEach(id => threads.descendants.get(id)?.forEach(post => folded.add(post.id)));
      posts.forEach((post, index) => {
        const pending = !showAll && index >= limit;
        const foldedReply = folded.has(post.id);
        if (pending) {
          if (!deferred.has(post) || post.querySelector('.forum-middle')) {
            const contents = document.createDocumentFragment();
            contents.append(...post.childNodes);
            deferred.set(post, contents);
            post.setAttribute('data-md3-discussion-pending', '');
          }
          return;
        }
        mountPost(post);
        post.toggleAttribute('data-md3-discussion-fold-hidden', foldedReply);
        if (foldedReply) return;
        if (!decorated.has(post)) {
          decorateDiscussionPost(post, threads.byId, threads.parents.get(post.id));
          decorated.add(post);
        }
        const replies = threads.parents.has(post.id) ? [] : threads.descendants.get(post.id) || [];
        const box = post.querySelector(':scope > .md3-discussion-box') || post;
        const footer = box.querySelector(':scope > .md3-discussion-footer');
        let toggle = footer.querySelector('.md3-discussion-thread-toggle');
        if (replies.length) {
          if (!toggle) {
            toggle = createButton({ variant: 'text', className: 'md3-discussion-thread-toggle' });
            footer.append(toggle);
          }
          const expanded = !collapsed.has(post.id);
          const controls = replies.map(reply => reply.id).join(' ');
          if (toggle.dataset.threadRoot !== post.id) toggle.dataset.threadRoot = post.id;
          if (toggle.getAttribute('aria-expanded') !== String(expanded)) toggle.setAttribute('aria-expanded', String(expanded));
          if (toggle.getAttribute('aria-controls') !== controls) toggle.setAttribute('aria-controls', controls);
          const label = (expanded ? 'Hide ' : 'Show ') + replies.length + (replies.length === 1 ? ' reply' : ' replies');
          if (toggle.dataset.replyLabel !== label) {
            toggle.dataset.replyLabel = label;
            toggle.textContent = label;
          }
        } else toggle?.remove();
      });
      const visible = post => post?.matches('.md3-discussion-post:not([hidden],.hidden,[data-md3-discussion-pending],[data-md3-discussion-fold-hidden])');
      section.querySelectorAll('.md3-discussion-conversation').forEach(group => {
        const replies = group.lastElementChild;
        replies.toggleAttribute('hidden', !Array.from(replies.children).some(visible));
        group.toggleAttribute('hidden', replies.hidden && !visible(group.firstElementChild));
      });
      const loaded = showAll ? posts.length : Math.min(limit, posts.length);
      const shown = posts.slice(0, loaded).filter(post => !folded.has(post.id)).length;
      const countLabel = posts.length + (posts.length === 1 ? ' comment' : ' comments');
      const statusLabel = shown === loaded ? `${shown} of ${posts.length} comments` : `${shown} shown · ${loaded} of ${posts.length} loaded`;
      if (count.textContent !== countLabel) count.textContent = countLabel;
      if (status.textContent !== statusLabel) status.textContent = statusLabel;
      more.hidden = loaded >= posts.length;
      all.hidden = loaded >= posts.length && !collapsed.size;
      controls.hidden = !posts.length;
      empty.hidden = Boolean(posts.length || source.querySelector('.thread-message,.thread-message-text'));
    } finally { if (!refreshing) observer.resume(); }
  };
  const navigateTo = (id, push = false) => {
    const index = posts.findIndex(post => post.id === id);
    if (index < 0) return false;
    const seen = new Set([id]);
    let parent = threads.parents.get(id);
    while (parent && !seen.has(parent)) {
      seen.add(parent); collapsed.delete(parent); parent = threads.parents.get(parent);
    }
    limit = Math.max(limit, index + 1);
    openDiscussion();
    applyLimit();
    if (push) pageHistory.pushState(null, '', '#' + id);
    resolvedHash = section.isConnected ? '#' + id : null;
    if (section.isConnected) {
      posts[index].scrollIntoView({ block: 'start', behavior: 'instant' });
      posts[index].focus({ preventScroll: true });
    }
    return true;
  };
  const syncHash = () => {
    if (/^#r\d+$/.test(location.hash) && location.hash !== resolvedHash) navigateTo(location.hash.slice(1));
    else if (['#comments', '#' + section.id].includes(location.hash) && location.hash !== resolvedHash) {
      openDiscussion();
      if (section.isConnected) {
        resolvedHash = location.hash;
        section.scrollIntoView({ block: 'start', behavior: 'instant' });
      }
    }
  };
  function refresh() {
    refreshing = true;
    observer.pause();
    try {
      const forums = source.matches('.forum') ? [source] : Array.from(source.querySelectorAll('.forum'));
      const active = forums.filter(forum => !forum.hidden && !forum.classList.contains('hidden') && getComputedStyle(forum).display !== 'none');
      posts = active.flatMap(forum => Array.from(forum.querySelectorAll('.post[id]')).filter(post => !post.hidden && !post.classList.contains('hidden')));
      for (const post of posts) {
        if (!order.has(post)) order.set(post, nextOrder++);
        if (!post.classList.contains('md3-discussion-post')) post.classList.add('md3-discussion-post');
      }
      posts.sort((a, b) => order.get(a) - order.get(b));
      const previous = threads;
      threads = buildDiscussionThreads(posts);
      for (const post of posts) {
        const parentId = threads.parents.get(post.id);
        const parent = threads.byId.get(parentId);
        const previousParent = previous.byId.get(previous.parents.get(post.id));
        if (changedPosts.has(post) || parent !== previousParent || changedPosts.has(parent)) decorated.delete(post);
        if (parentId && post.dataset.md3DiscussionParent !== parentId) post.dataset.md3DiscussionParent = parentId;
        if (!parentId && post.hasAttribute('data-md3-discussion-parent')) delete post.dataset.md3DiscussionParent;
      }
      changedPosts.clear();
      source.querySelectorAll('.threading[data-threading-reply-parent]').forEach(wrapper => {
        if (nativeFolds.has(wrapper)) return;
        nativeFolds.add(wrapper);
        const parentId = wrapper.getAttribute('data-threading-reply-parent');
        if (!threads.parents.has(parentId) && wrapper.style.display === 'none' && wrapper.previousElementSibling?.matches('.post-folded-replies')) collapsed.add(parentId);
      });
      collapsed.forEach(id => { if (threads.parents.has(id) || !threads.descendants.get(id)?.length) collapsed.delete(id); });
      arrangeDiscussionConversations(active, posts, threads);
      hideDiscussionPlacements(source);
      applyLimit();
    } finally { refreshing = false; observer.resume(); }
    syncHash();
  }
  cleanups.push(pageListen(more, 'click', () => { limit += batchSize; applyLimit(); }));
  cleanups.push(pageListen(all, 'click', () => { showAll = true; collapsed.clear(); applyLimit(); }));
  cleanups.push(pageListen(section, 'click', event => {
    const toggle = event.target.closest?.('.md3-discussion-thread-toggle');
    if (toggle) {
      const id = toggle.dataset.threadRoot;
      if (collapsed.has(id)) {
        collapsed.delete(id);
        for (const reply of threads.descendants.get(id) || []) limit = Math.max(limit, posts.indexOf(reply) + 1);
      } else collapsed.add(id);
      applyLimit(); event.preventDefault(); return;
    }
    const link = event.target.closest?.('a[href]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (_) { return; }
    if (url.origin === location.origin && url.pathname === location.pathname && url.search === location.search && /^#r\d+$/.test(url.hash) && navigateTo(url.hash.slice(1), true)) event.preventDefault();
  }));
  cleanups.push(pageListen(section, 'keydown', event => {
    if (!event.target.matches?.('.md3-discussion-vote') || event.target.getAttribute('aria-disabled') === 'true' || !['Enter', ' '].includes(event.key)) return;
    event.preventDefault(); event.target.click();
  }));
  cleanups.push(pageListen(window, 'hashchange', () => { resolvedHash = null; syncHash(); }));
  // Article-level Jump to comments and live-update Last comment links sit
  // outside this section. Reveal the target before native fragment scrolling.
  cleanups.push(pageListen(document, 'click', event => {
    if (!section.isConnected || event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest?.('a[href]');
    if (!link || section.contains(link)) return;
    let url;
    try { url = new URL(link.href, location.href); } catch (_) { return; }
    if (url.origin !== location.origin || url.pathname !== location.pathname || url.search !== location.search) return;
    if (/^#r\d+$/.test(url.hash)) {
      if (navigateTo(url.hash.slice(1), true)) event.preventDefault();
    } else if (['#comments', '#' + section.id].includes(url.hash)) {
      openDiscussion();
      pageHistory.pushState(null, '', url.href);
      resolvedHash = null; syncHash(); event.preventDefault();
    }
  }));
  refresh(); observe();
  pageFrame(() => { if (section.isConnected) syncHash(); });
  sources.set(source, section);
  disposers.set(section, () => {
    observer.disconnect();
    pageCancelFrame(refreshFrame);
    source.querySelectorAll('[data-md3-discussion-pending]').forEach(mountPost);
    cleanups.forEach(cleanup => cleanup());
    sources.delete(source);
    disposers.delete(section);
  });
  return section;
}
function disposeDiscussion(section) { disposers.get(section)?.(); }
export { buildDiscussion, disposeDiscussion };
