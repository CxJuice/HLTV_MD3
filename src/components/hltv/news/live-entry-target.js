// Numeric live-news links use #44 while native entry IDs use f44.
// Prefer a real ID before applying that numeric alias, and leave other hashes alone.
function resolveLiveEntry(entries, hash) {
  if (!hash || hash[0] !== '#') return null;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch (_) { return null; }
  if (!id) return null;
  return entries.find(entry => entry.id === id)
    || (/^\d+$/.test(id) ? entries.find(entry => entry.id === 'f' + id) : null)
    || null;
}
export { resolveLiveEntry };
