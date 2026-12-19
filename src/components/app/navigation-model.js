function collectNavigationGroups(root, baseUrl) {
  const read = node => {
    const label = node.textContent.replace(/\s+/g, ' ').trim();
    let href = null;
    try {
      const raw = node.getAttribute('href');
      const url = raw && raw !== '#' ? new URL(raw, baseUrl) : null;
      if (url && ['http:', 'https:'].includes(url.protocol)) href = url.href;
    } catch (_) { /* Keep menu-only categories without a destination. */ }
    return { label, href };
  };
  return Array.from(root?.querySelectorAll('.nav-link') || []).map(source => {
    const group = read(source);
    const seen = new Set();
    group.items = Array.from((source.closest('.nav-item') || source.parentElement).querySelectorAll('.dropdown-link')).map(read).filter(item => {
      if (!item.label || !item.href || seen.has(item.href)) return false;
      seen.add(item.href); return true;
    });
    return group;
  }).filter(group => group.label && (group.href || group.items.length));
}
export { collectNavigationGroups };
