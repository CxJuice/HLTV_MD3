import { readSetting, writeSetting } from './settings.js';
import { installUserscriptStyle } from './styles.js';
import css from '../styles/main/flags.css';
import countries from '../styles/main/player-country.css';

const flagKey = 'hltv-md3-flags-visible';
const logoKey = 'hltv-md3-home-match-badges';

export function readFlagSettings() {
  return {
    hidden: String(readSetting(flagKey, 'true')) === 'false',
    logos: readSetting(logoKey, 'flags') === 'logos'
  };
}

function applyFlagSettings({ hidden, logos }) {
  const html = document.documentElement;
  html.toggleAttribute('data-hltv-md3-hide-flags', hidden);
  if (html.hasAttribute('data-hltv-md3-team-logos') !== logos) {
    html.toggleAttribute('data-hltv-md3-team-logos', logos);
    document.dispatchEvent(new Event('md3-team-logos'));
  }
}

export function saveFlagSettings({ hidden, logos }) {
  if (hidden !== undefined) writeSetting(flagKey, String(!hidden));
  writeSetting(logoKey, logos ? 'logos' : 'flags');
  applyFlagSettings({ hidden: hidden ?? readFlagSettings().hidden, logos });
}

export function installFlagVisibility() {
  const style = document.createElement('style');
  style.id = 'hltv-md3-flag-visibility';
  style.textContent = css + countries;
  installUserscriptStyle(style);
  const sync = () => applyFlagSettings(readFlagSettings());
  sync();
  window.addEventListener('storage', event => {
    if (event.key === flagKey || event.key === logoKey || event.key === null) sync();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) sync();
  });
}
