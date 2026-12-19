const MAP_KEYS = new Set(['ancient', 'anubis', 'cache', 'cobblestone', 'dust2', 'inferno', 'mirage', 'nuke', 'overpass', 'train', 'vertigo']);
function mapArtwork(name, fallback) {
  const key = String(name || '').toLowerCase().replace(/^de[\s_-]+/, '').replace(/[^a-z0-9]/g, '');
  if (!MAP_KEYS.has(key)) return fallback;
  return { src: '/img/static/statsmatchmaps/' + key + '.png', width: 282, height: 110, alt: name };
}
function mapArtworkFromUrl(src) {
  try {
    const url = new URL(src, 'https://www.hltv.org/');
    if (!['http:', 'https:'].includes(url.protocol) || !['hltv.org', 'www.hltv.org'].includes(url.hostname)) return null;
    const match = url.pathname.match(/^\/img\/static\/(?:maps|statsmatchmaps)\/([a-z0-9]+)\.png$/i);
    const artwork = match && mapArtwork(match[1]);
    return artwork ? { ...artwork, src: new URL(artwork.src, url).href } : null;
  } catch (_) { return null; }
}
export { mapArtwork, mapArtworkFromUrl };
