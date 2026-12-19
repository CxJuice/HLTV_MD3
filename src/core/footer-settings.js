import { readSetting, writeSetting } from './settings.js';

const keys = ['shop', 'app', 'links'];
const storageKey = key => 'hltv-md3-footer-' + key + '-visible';

export function readFooterVisibility() {
  return Object.fromEntries(keys.map(key => [key, String(readSetting(storageKey(key), 'true')) !== 'false']));
}

export function applyFooterVisibility(root, visibility = readFooterVisibility()) {
  if (!root) return;
  for (const item of root.querySelectorAll('[data-footer-module]')) {
    item.hidden = visibility[item.dataset.footerModule] === false;
  }
  const promos = root.querySelector('.md3f-promos');
  if (promos) promos.hidden = !promos.querySelector(':scope > :not([hidden])');
}

export function saveFooterVisibility(visibility) {
  for (const key of keys) writeSetting(storageKey(key), String(visibility[key]));
  applyFooterVisibility(document.getElementById('hltv-md3-footer-root'), visibility);
}
