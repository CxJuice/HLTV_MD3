// Google Material Color Utilities, Apache-2.0. Bundled locally at build time.
// License: src/vendor/material-color-utilities-LICENSE.txt
import { Hct, SchemeTonalSpot, argbFromHex, hexFromArgb, xyzFromArgb } from '@material/material-color-utilities';

const DEFAULT_THEME_COLOR = '#346da3';
const THEME_COLOR_KEY = 'hltv-md3-theme-seed';
const roles = ('primary onPrimary primaryContainer onPrimaryContainer inversePrimary '
  + 'secondary onSecondary secondaryContainer onSecondaryContainer tertiary onTertiary tertiaryContainer onTertiaryContainer '
  + 'error onError errorContainer onErrorContainer background onBackground surface surfaceDim surfaceBright '
  + 'surfaceContainerLowest surfaceContainerLow surfaceContainer surfaceContainerHigh surfaceContainerHighest '
  + 'onSurface surfaceVariant onSurfaceVariant outline outlineVariant shadow scrim inverseSurface inverseOnSurface surfaceTint '
  + 'primaryFixed primaryFixedDim onPrimaryFixed onPrimaryFixedVariant secondaryFixed secondaryFixedDim onSecondaryFixed onSecondaryFixedVariant '
  + 'tertiaryFixed tertiaryFixedDim onTertiaryFixed onTertiaryFixedVariant').split(' ');
const cache = new Map();
function normalizeThemeColor(value) {
  if (typeof value !== 'string') return null;
  const hex = value.trim().replace(/^#/, '');
  if (/^[a-f\d]{3}$/i.test(hex)) return '#' + [...hex].map(c => c + c).join('').toLowerCase();
  return /^[a-f\d]{6}$/i.test(hex) ? '#' + hex.toLowerCase() : null;
}
const DEFAULT_COLORS = Object.freeze({
  secondary: null, tertiary: null, lightBackground: null, darkBackground: null
});
function normalizeThemeColors(colors) {
  return Object.fromEntries(Object.entries(DEFAULT_COLORS).map(([key, fallback]) =>
    [key, normalizeThemeColor(colors?.[key]) || fallback]));
}
// MCU returns relative luminance (XYZ Y) on a 0–100 scale.
const luminance = color => xyzFromArgb(argbFromHex(color))[1];
function readable(foreground, background) {
  const a = luminance(foreground), b = luminance(background);
  return (Math.max(a, b) + 5) / (Math.min(a, b) + 5) >= 4.5;
}
function foregroundFor(background, preferred) {
  if (readable(preferred, background)) return preferred;
  return readable('#ffffff', background) ? '#ffffff' : '#000000';
}
function buildThemePalette(seed = DEFAULT_THEME_COLOR, colors) {
  const color = normalizeThemeColor(seed);
  if (!color) throw new TypeError('Expected a 3 or 6 digit HEX theme color.');
  const options = normalizeThemeColors(colors);
  const key = [color, ...Object.values(options)].join('/');
  if (cache.has(key)) return cache.get(key);
  const hct = Hct.fromInt(argbFromHex(color));
  const scheme = (custom, darkMode) => {
    const dark = custom ? readable('#ffffff', custom) : darkMode;
    const source = new SchemeTonalSpot(hct, dark, 0);
    const tokens = Object.fromEntries(roles.map(role => [role, hexFromArgb(source[role])]));
    const background = custom || tokens.surface;
    if (custom) {
      // Preserve the user's exact surface. Shift the container ramp with it,
      // compressing the steps on mid-tone backgrounds to protect contrast.
      const base = Hct.fromInt(argbFromHex(custom));
      const surfaceTone = Hct.fromInt(source.surface).tone;
      const strength = Math.min(1, Math.abs(base.tone - 50) / 36);
      for (const role of roles.filter(key => /^surface(Container|Bright|Dim)/.test(key))) {
        const delta = Hct.fromInt(source[role]).tone - surfaceTone;
        const tone = Math.max(0, Math.min(100, base.tone + delta * strength));
        tokens[role] = hexFromArgb(Hct.from(base.hue, Math.min(12, base.chroma), tone).toInt());
      }
    }
    tokens.background = tokens.surface = background;
    tokens.onBackground = tokens.onSurface = foregroundFor(background, tokens.onSurface);
    tokens.onSurfaceVariant = foregroundFor(background, tokens.onSurfaceVariant);
    for (const [role, chosen] of [['primary', color], ['secondary', options.secondary], ['tertiary', options.tertiary]]) {
      const name = role[0].toUpperCase() + role.slice(1);
      // Independent accents need their own containers and fixed tones as well.
      if (chosen && role !== 'primary') {
        const accent = new SchemeTonalSpot(Hct.fromInt(argbFromHex(chosen)), dark, 0);
        for (const token of roles.filter(t => t.toLowerCase().includes(role))) {
          tokens[token] = hexFromArgb(accent[token.replace(role, 'primary').replace(name, 'Primary')]);
        }
      }
      if (role !== 'primary' && chosen && readable(chosen, background)) tokens[role] = chosen;
      tokens[role] = foregroundFor(background, tokens[role]);
      tokens['on' + name] = foregroundFor(tokens[role], tokens['on' + name]);
    }
    if (custom) {
      tokens.error = foregroundFor(background, tokens.error);
      tokens.onError = foregroundFor(tokens.error, tokens.onError);
      tokens.outline = foregroundFor(background, tokens.outline);
    }
    tokens.surfaceTint = tokens.primary;
    return Object.freeze(Object.fromEntries(roles.map(role => [
      '--md-sys-color-' + role.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase()), tokens[role]
    ])));
  };
  const result = Object.freeze({ seed: color, light: scheme(options.lightBackground, false), dark: scheme(options.darkBackground, true) });
  if (cache.size >= 24) cache.delete(cache.keys().next().value);
  cache.set(key, result); return result;
}
export { foregroundFor, DEFAULT_THEME_COLOR, DEFAULT_COLORS, THEME_COLOR_KEY, normalizeThemeColor, normalizeThemeColors, buildThemePalette };
