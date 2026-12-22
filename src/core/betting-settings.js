import { readSetting, writeSetting } from './settings.js';
import { installUserscriptStyle } from './styles.js';
import { createElement } from '../components/foundation/element.js';
import { dataAnchor } from '../components/navigation/link.js';
import css from '../styles/main/betting.css';

const key = 'hltv-md3-betting-visible';
export function readBettingVisibility() {
  return String(readSetting(key, 'true')) !== 'false';
}

function applyVisibility(visible) {
  const html = document.documentElement;
  if (!visible) ensureBettingStyles();
  if (html.hasAttribute('data-hltv-md3-hide-betting') === !visible) return;
  html.toggleAttribute('data-hltv-md3-hide-betting', !visible);
  document.dispatchEvent(new Event('md3-betting-visibility'));
}

export function saveBettingVisibility(visible) {
  writeSetting(key, String(visible));
  applyVisibility(visible);
}

// The filter has many link and descendant selectors. Load it only when the
// user hides betting content or a dedicated page needs the notice styles.
function ensureBettingStyles() {
  if (document.getElementById('hltv-md3-betting-visibility')) return;
  const style = createElement('style');
  style.id = 'hltv-md3-betting-visibility';
  style.textContent = css;
  installUserscriptStyle(style);
}

export function installBettingVisibility() {
  const sync = () => applyVisibility(readBettingVisibility());
  sync();
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) sync();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) sync();
  });
}

// Keep the real page mounted so saving the setting restores it without a reload.
export function prepareBettingPage(root, route) {
  if (root.hasAttribute('data-md3-betting-page')) return;
  const dedicated = /^\/(?:(?:[a-z]{2}-[a-z]{2}\/)?(?:betting|apostas|casino-hub|casino|odds)|forums\/betting)(?:\/|$)/i.test(route);
  const thread = route.startsWith('/forums/threads/') && root.querySelector('.md3fs-breadcrumbs a[href$="/forums/betting"]');
  if (!dedicated && !thread) return;
  ensureBettingStyles();
  root.setAttribute('data-md3-betting-page', '');
  root.translate = false;
  const notice = createElement('section', 'md3-betting-notice');
  notice.lang = 'en';
  notice.append(createElement('h1', '', 'Betting content hidden'),
    createElement('p', '', 'Enable “Show betting content” in plugin settings to view this page.'),
    dataAnchor('/matches', '', 'View matches'));
  root.prepend(notice);
}
