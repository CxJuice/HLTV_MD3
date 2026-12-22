import { readSetting, writeSetting } from './settings.js';

const key = 'hltv-md3-language';
const changed = 'hltv-md3-language-change';
const valid = value => value === 'zh-CN' || value === 'en' ? value : 'auto';
let preference;

export function languagePreference() {
  return preference ??= valid(readSetting(key, 'auto'));
}

export function resolveLanguage(value, locale) {
  if (valid(value) !== 'auto') return value;
  return /^zh(?:[-_]|$)/i.test(locale) ? 'zh-CN' : 'en';
}

export function language() {
  const browser = window.navigator;
  return resolveLanguage(languagePreference(), browser.language || browser.languages?.[0]);
}

export function bilingual(en, zh) {
  return language() === 'zh-CN' ? zh : en;
}

// A runtime route is a same-origin document. Update both surfaces so Back
// restores the same language without reloading a form or losing a selection.
export function saveLanguage(value) {
  preference = valid(value);
  writeSetting(key, preference);
  const host = window.frameElement?.dataset.hltvMd3RouteFrame ? window.parent.document : document;
  host.dispatchEvent(new CustomEvent(changed, { detail: preference }));
  for (const frame of host.querySelectorAll('iframe[data-hltv-md3-route-frame="true"]')) {
    frame.contentDocument?.dispatchEvent(new CustomEvent(changed, { detail: preference }));
  }
}

export function watchLanguage(update) {
  document.addEventListener(changed, event => {
    preference = valid(event.detail);
    update();
  });
  window.addEventListener('languagechange', () => {
    if (preference === 'auto') update();
  });
  update();
}
