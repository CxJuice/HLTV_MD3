// Do not put notranslate on an ancestor of prose. Some translators skip the
// entire subtree even when a descendant explicitly opts back in.
export function protectInterface(node) {
  if (!node || node.getAttribute('translate') === 'no' || node.classList.contains('notranslate')) return;
  node.dataset.md3Interface = '';
  node.translate = false;
  node.classList.add('notranslate');
}

// Cover siblings along each path, rather than visiting every cell, icon or
// hidden source node. Run synchronously before the browser sees the SPA batch.
export function allowReadingContent(root, regions) {
  const paths = new Set();
  for (const region of regions) {
    for (let node = region; node && node !== root && !paths.has(node); node = node.parentElement) {
      paths.add(node);
    }
  }
  for (const parent of [root, ...paths]) {
    if (regions.has(parent)) continue;
    for (const child of parent.children) {
      if (!paths.has(child) && !child.matches('script, style, link, meta, template')) protectInterface(child);
    }
  }
}

export function configureBrowserTranslation(root) {
  const regions = new Set(root.querySelectorAll(
    '.md3-article-title, .md3-article-summary, .md3-article-body, .md3a-live-summary, .md3fs-post-body, .md3-discussion-source'
  ));
  for (const region of regions) {
    if (region.matches('.md3-discussion-source')) continue;
    if (!region.lang) region.lang = 'en';
    region.translate = true;
  }
  allowReadingContent(document.body, regions);
}
