import { component, createElement } from '../foundation/element.js';
import { appendDataImage } from './image.js';
import { installUserscriptStyle } from '../../core/styles.js';
import css from './editorial-media.css';

function createEditorialMedia(data, { className = '', imageClass = '', alt = '', loading = 'lazy', fit = 'contain' } = {}) {
  if (!data?.src) return null;
  if (!document.getElementById('hltv-md3-editorial-media-styles')) {
    const style = createElement('style'); style.id = 'hltv-md3-editorial-media-styles'; style.textContent = css; installUserscriptStyle(style);
  }
  const frame = component(createElement('span', ('md3-editorial-media ' + className).trim()), 'editorial-media');
  if (fit === 'cover') frame.classList.add('is-cover');
  const image = appendDataImage(frame, data, imageClass, alt, loading);
  const sync = () => {
    if (!image.naturalWidth || !image.naturalHeight) return;
    image.width = image.naturalWidth; image.height = image.naturalHeight;
  };
  image.addEventListener('load', sync);
  if (image.complete) sync();
  return frame;
}
export { createEditorialMedia };
