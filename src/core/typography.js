import { readSetting, writeSetting } from './settings.js';

const key = 'hltv-md3-typography';
const offsets = new Map([['compact', '-1px'], ['standard', '0px'], ['large', '1px']]);
const weights = new Set(['400', '500', '600']);
const fallback = 'Roboto, "Segoe UI", "PingFang SC", "Microsoft YaHei UI", "Noto Sans CJK SC", system-ui, sans-serif';

export function validFamily(name) {
  return typeof name === 'string' && name.length <= 128 && name.trim() === name &&
    !/[\x00-\x1f\x7f"\\;{}]/.test(name) && !name.startsWith('@');
}

function normalize(value) {
  return {
    family: validFamily(value?.family) ? value.family : '',
    size: offsets.has(value?.size) ? value.size : 'standard',
    weight: weights.has(value?.weight) ? value.weight : '400'
  };
}

export function readTypography() {
  try { return normalize(JSON.parse(readSetting(key, 'null'))); }
  catch { return normalize(); }
}

export function applyTypography(element, value) {
  const { family, size, weight } = normalize(value);
  element.style.setProperty('--md3-font', family ? '"' + family + '", ' + fallback : fallback);
  element.style.setProperty('--md3-size-offset', offsets.get(size));
  element.style.setProperty('--md3-body-weight', weight);
}

export function saveTypography(value) {
  const settings = normalize(value);
  writeSetting(key, JSON.stringify(settings));
  const host = window.frameElement?.dataset.hltvMd3RouteFrame ? window.parent.document : document;
  applyTypography(host.documentElement, settings);
  for (const frame of host.querySelectorAll('iframe[data-hltv-md3-route-frame="true"]')) {
    const root = frame.contentDocument?.documentElement;
    if (root) applyTypography(root, settings);
  }
}
