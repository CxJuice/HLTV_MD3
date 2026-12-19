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
  if (html.hasAttribute('data-hltv-md3-hide-betting') === !visible) return;
  html.toggleAttribute('data-hltv-md3-hide-betting', !visible);
  document.dispatchEvent(new Event('md3-betting-visibility'));
}

export function saveBettingVisibility(visible) {
  writeSetting(key, String(visible));
  applyVisibility(visible);
}

export function installBettingVisibility() {
  const style = createElement('style');
  style.id = 'hltv-md3-betting-visibility';
  style.textContent = css;
  installUserscriptStyle(style);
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
  root.setAttribute('data-md3-betting-page', '');
  const notice = createElement('section', 'md3-betting-notice');
  notice.lang = 'zh-CN';
  notice.append(createElement('h1', '', '已隐藏菠菜内容'),
    createElement('p', '', '可以在插件设置中重新开启“显示菠菜内容”。'),
    dataAnchor('/matches', '', '查看比赛'));
  root.prepend(notice);
}
