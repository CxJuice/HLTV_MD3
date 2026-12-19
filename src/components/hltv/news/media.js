import { createElement } from '../../foundation/element.js';

// Keep live provider nodes: X owns the iframe height and its postMessage resize
// listener; rebuilding the frame breaks that relationship and crops the post.
function adoptArticleSocial(source) {
  const wrapper = createElement('div', 'md3a-social-embed');
  // HLTV may replace the placeholder asynchronously. Keep the post as the
  // only child so X owns its own actions, border and corner treatment.
  wrapper.append(source);
  return wrapper;
}
function adoptArticlePicture(source) {
  source.classList.add('md3a-picture');
  source.querySelectorAll('source[data-srcset]').forEach(node => {
    if (!node.hasAttribute('srcset')) node.setAttribute('srcset', node.getAttribute('data-srcset'));
  });
  source.querySelectorAll('img').forEach(adoptArticleImage);
  return source;
}
function adoptArticleImage(source) {
  source.classList.add('md3a-image');
  if (source.closest('table')) source.classList.add('md3a-table-image');
  else if (source.matches('.flag,.team-logo,.teamLogo') || Number(source.getAttribute('width')) > 0 && Number(source.getAttribute('width')) <= 40) source.classList.add('md3a-inline-image');
  const src = source.getAttribute('src') || '';
  if (!src || src.startsWith('data:image/gif')) {
    const lazySrc = source.getAttribute('data-src') || source.getAttribute('data-original') || source.getAttribute('data-lazy-src');
    if (lazySrc) source.setAttribute('src', lazySrc);
  }
  if (!source.hasAttribute('srcset') && source.hasAttribute('data-srcset')) source.setAttribute('srcset', source.getAttribute('data-srcset'));
  source.decoding = 'async';
  if (!source.hasAttribute('loading')) source.loading = 'lazy';
  return source;
}
export { adoptArticleSocial, adoptArticlePicture, adoptArticleImage };
