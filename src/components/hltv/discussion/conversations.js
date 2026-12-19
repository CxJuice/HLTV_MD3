import { createElement } from '../../foundation/element.js';

// Adopt native nodes once; keep native wrappers available for asynchronous inserts.
function arrangeDiscussionConversations(forums, posts, threads) {
  for (const forum of forums) {
    let host = forum.querySelector(':scope > .md3-discussion-conversations');
    if (!host) {
      host = createElement('div', 'md3-discussion-conversations');
      forum.prepend(host);
    }
    const groups = new Map(Array.from(host.children, group => [group.dataset.threadId, group]));
    const used = new Set();
    const rootOrder = posts.filter(item => item.closest('.forum') === forum && threads.roots.get(item.id) === item.id).map(item => item.id);
    for (const post of posts.filter(item => item.closest('.forum') === forum)) {
      const rootId = threads.roots.get(post.id);
      let group = groups.get(rootId);
      if (!group) {
        group = createElement('div', 'md3-discussion-conversation');
        group.dataset.threadId = rootId;
        group.append(createElement('div', 'md3-discussion-replies'));
        groups.set(rootId, group);
        host.append(group);
      }
      used.add(rootId);
      const replies = group.querySelector(':scope > .md3-discussion-replies');
      if (post.id === rootId) {
        if (post.parentElement !== group) group.insertBefore(post, replies);
      } else if (post.parentElement !== replies) replies.append(post);
    }
    for (const [id, group] of groups) {
      if (used.has(id)) continue;
      // Retain natively hidden posts so unhiding them still triggers adoption.
      for (const post of group.querySelectorAll('.post[id]')) forum.append(post);
      group.remove();
    }
    for (const [index, id] of rootOrder.entries()) {
      const group = groups.get(id);
      if (host.children[index] !== group) host.insertBefore(group, host.children[index] || null);
    }
  }
}
export { arrangeDiscussionConversations };
