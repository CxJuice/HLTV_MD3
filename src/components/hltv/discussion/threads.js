const sourceParents = new WeakMap();
function discussionParentId(post) {
  const forum = post.closest('.forum');
  for (let parent = post.parentElement; parent && parent !== forum; parent = parent.parentElement) {
    if (parent.classList.contains('md3-discussion-conversation')) break;
    const id = parent.getAttribute('data-threading-reply-parent');
    if (id) { sourceParents.set(post, id); return id; }
    if (parent.classList.contains('children') && parent.previousElementSibling?.matches('.post[id]')) {
      sourceParents.set(post, parent.previousElementSibling.id); return parent.previousElementSibling.id;
    }
    if (parent.matches('.post[id]')) { sourceParents.set(post, parent.id); return parent.id; }
  }
  return sourceParents.get(post) || '';
}
function buildDiscussionThreads(posts) {
  const byId = new Map(posts.map(post => [post.id, post]));
  const parents = new Map();
  const descendants = new Map(posts.map(post => [post.id, []]));
  for (const post of posts) {
    const parent = discussionParentId(post);
    if (parent !== post.id && byId.has(parent)) parents.set(post.id, parent);
  }
  // Break malformed cycles before grouping so every post has exactly one root.
  for (const post of posts) {
    const seen = new Set([post.id]);
    let cursor = post.id;
    while (parents.has(cursor)) {
      const parent = parents.get(cursor);
      if (seen.has(parent)) { parents.delete(cursor); break; }
      seen.add(parent); cursor = parent;
    }
  }
  const roots = new Map();
  for (const post of posts) {
    const seen = new Set([post.id]);
    let root = post.id;
    let parent = parents.get(post.id);
    while (parent && !seen.has(parent)) {
      seen.add(parent);
      descendants.get(parent)?.push(post);
      root = parent;
      parent = parents.get(parent);
    }
    roots.set(post.id, root);
  }
  return { byId, parents, descendants, roots };
}
export { discussionParentId, buildDiscussionThreads };
