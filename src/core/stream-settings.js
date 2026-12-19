import { readSetting, writeSetting } from './settings.js';

const STREAM_PLAYER_KEY = 'hltv-md3-stream-player-visible';
const STREAM_DIRECTORY_KEY = 'hltv-md3-stream-directory-visible';

function readStreamVisibility() {
  const enabled = key => String(readSetting(key, 'true')) !== 'false';
  return { player: enabled(STREAM_PLAYER_KEY), directory: enabled(STREAM_DIRECTORY_KEY) };
}

function applyStreamVisibility(visibility = readStreamVisibility()) {
  document.documentElement.dataset.hltvMd3StreamPlayer = String(visibility.player);
  document.documentElement.dataset.hltvMd3StreamDirectory = String(visibility.directory);
  document.dispatchEvent(new CustomEvent('hltv-md3-stream-visibility', { detail: visibility }));
}

function saveStreamVisibility(visibility) {
  writeSetting(STREAM_PLAYER_KEY, String(visibility.player));
  writeSetting(STREAM_DIRECTORY_KEY, String(visibility.directory));
  applyStreamVisibility(visibility);
}

export { readStreamVisibility, applyStreamVisibility, saveStreamVisibility };
