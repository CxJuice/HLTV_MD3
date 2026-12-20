import { createElement } from '../../foundation/element.js';
import { createNativeButton } from '../../actions/native-button.js';

// The visible preview omits the last photos. The modal template contains the
// complete sequence, including the first slide, in its thumbnail strip.
export function buildArticleGallery(source) {
  const template = source.querySelector('template')?.content;
  const images = template?.querySelectorAll('.carousel-thumbnail img');
  if (!images?.length) return null;
  const photos = Array.from(images, image => {
    const src = image.getAttribute('data-src') || image.getAttribute('src');
    if (!src?.trim()) return null;
    let url;
    try {
      url = new URL(src, document.baseURI);
    } catch {
      return null;
    }
    if (!['https:', 'http:'].includes(url.protocol)) return null;
    return { src: url.href, alt: image.alt || image.title };
  });
  if (photos.includes(null)) return null;

  const gallery = createElement('figure', 'md3a-gallery');
  gallery.setAttribute('aria-label', 'Photo gallery');
  const stage = createNativeButton({ className: 'md3a-gallery-stage', ariaLabel: 'Enlarge photo' });
  const preview = createElement('img');
  preview.loading = 'lazy';
  stage.append(preview);
  const strip = createElement('div', 'md3a-gallery-strip');
  const dialog = createElement('dialog', 'md3a-gallery-dialog');
  dialog.setAttribute('aria-label', 'Enlarged photo');
  const full = createElement('img');
  const counters = [];
  let current = 0;
  function select(index) {
    current = (index + photos.length) % photos.length;
    const photo = photos[current];
    Object.assign(preview, photo);
    if (dialog.open) Object.assign(full, photo);
    for (const counter of counters) counter.textContent = (current + 1) + ' / ' + photos.length;
    const thumb = strip.children[current];
    strip.querySelector('[aria-current]')?.removeAttribute('aria-current');
    thumb.setAttribute('aria-current', 'true');
    if (strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft = thumb.offsetLeft - (strip.clientWidth - thumb.offsetWidth) / 2;
    }
  }
  function controls(expanded) {
    const bar = createElement('div', 'md3a-gallery-controls');
    const counter = createElement('span');
    counter.setAttribute('aria-live', 'polite');
    counters.push(counter);
    bar.append(
      createNativeButton({ label: '‹', ariaLabel: 'Previous photo', onClick: () => select(current - 1) }),
      counter,
      createNativeButton({ label: '›', ariaLabel: 'Next photo', onClick: () => select(current + 1) })
    );
    if (expanded) bar.append(createNativeButton({ label: '×', ariaLabel: 'Close gallery', onClick: () => dialog.close() }));
    return bar;
  }
  photos.forEach((photo, index) => {
    const thumb = createNativeButton({ ariaLabel: 'Photo ' + (index + 1), onClick: () => select(index) });
    const image = createElement('img');
    image.loading = 'lazy';
    image.alt = '';
    image.src = photo.src;
    thumb.append(image);
    strip.append(thumb);
  });
  stage.addEventListener('click', () => {
    Object.assign(full, photos[current]);
    dialog.showModal();
  });
  gallery.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    select(current + (event.key === 'ArrowLeft' ? -1 : 1));
    if (strip.contains(event.target)) strip.children[current].focus({ preventScroll: true });
  });
  dialog.append(full, controls(true));
  gallery.append(stage, controls(false), strip, dialog);
  select(0);
  return gallery;
}
