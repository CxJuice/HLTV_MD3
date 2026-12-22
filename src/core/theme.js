import { createMaterialSymbol } from "../components/foundation/material-symbols.js";
import { createNativeButton } from "../components/actions/native-button.js";
import css0 from "../components/styles/theme-css.js";
import { readSetting, writeSetting } from "./settings.js";
import { DEFAULT_THEME_COLOR, THEME_COLOR_KEY, normalizeThemeColor, normalizeThemeColors, buildThemePalette } from './theme-palette.js';

const STORAGE_KEY = "hltv-md3-theme";
const STYLE_ID = "hltv-md3-styles";
const styles = css0;
let preview = null;
const COLORS_KEY = 'hltv-md3-theme-colors';
function currentThemeColors() {
  try {
    return normalizeThemeColors(JSON.parse(readSetting(COLORS_KEY, 'null')));
  } catch {
    return normalizeThemeColors();
  }
}
function currentThemeColor() {
  const seed = normalizeThemeColor(readSetting(THEME_COLOR_KEY, DEFAULT_THEME_COLOR));
  if (seed === '#4056a1' && !readSetting(COLORS_KEY, null)) return DEFAULT_THEME_COLOR;
  return seed || DEFAULT_THEME_COLOR;
}
function previewTheme(seed, mode, colors) { preview = { seed, mode, colors }; applyTheme(); }
function clearThemePreview() { preview = null; applyTheme(); }
function saveThemePreferences(seed, mode, colors = currentThemeColors()) {
  const normalized = normalizeThemeColor(seed);
  if (!normalized || !['system', 'light', 'dark'].includes(mode)) return false;
  writeSetting(COLORS_KEY, JSON.stringify(normalizeThemeColors(colors)));
  writeSetting(THEME_COLOR_KEY, normalized); writeSetting(STORAGE_KEY, mode);
  preview = null; applyTheme(); return true;
}
function currentTheme() {
  const saved = readSetting(STORAGE_KEY, "system");
  return saved === "light" || saved === "dark" ? saved : "system";
}
function isDark() {
  const appliedTheme = document.documentElement.getAttribute("data-hltv-md3-theme");
  if (appliedTheme === "dark" || appliedTheme === "light") return appliedTheme === "dark";
  const theme = currentTheme();
  return theme === "dark" || theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}
function applyThemeColors() {
  const theme = preview?.mode || currentTheme();
  const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const effectiveTheme = theme === 'system' ? systemDark ? 'dark' : 'light' : theme;
  document.documentElement.setAttribute("data-hltv-md3-theme", effectiveTheme);
  const palette = buildThemePalette(preview?.seed || currentThemeColor(), preview?.colors || currentThemeColors());
  document.documentElement.dataset.hltvMd3ThemeSeed = palette.seed;
  document.documentElement.style.colorScheme = effectiveTheme;
  Object.entries(palette[effectiveTheme]).forEach(([name, value]) => document.documentElement.style.setProperty(name, value));
  return effectiveTheme;
}
function applyTheme() {
  const effectiveTheme = applyThemeColors();
  document.querySelectorAll("img[data-md3-light-src][data-md3-dark-src]").forEach((image) => {
    const src = effectiveTheme === "dark" ? image.dataset.md3DarkSrc : image.dataset.md3LightSrc;
    if (src && image.getAttribute("src") !== src) image.src = src;
  });
  resetSiteBackground();
  document.querySelectorAll("#hltv-md3-theme-toggle, #hltv-md3-theme-toggle-mobile, .md3-theme-toggle").forEach((button) => {
    const dark = effectiveTheme === "dark";
    button.setAttribute("aria-pressed", String(dark));
    button.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    button.title = dark ? "Switch to light theme" : "Switch to dark theme";
    button.replaceChildren(createMaterialSymbol(dark ? "light_mode" : "dark_mode"));
  });
}
function resetSiteBackground() {
  if (!document.body) return;
  const body = document.body;
  body.style.setProperty("background-color", "var(--md-sys-color-surface)", "important");
  body.style.setProperty("background-image", "none", "important");
}
function toggleTheme() {
  const next = isDark() ? "light" : "dark";
  writeSetting(STORAGE_KEY, next);
  applyTheme();
}
function createThemeToggle(id) {
  const button = createNativeButton({ className: "", label: void 0 });
  button.id = id;
  button.type = "button";
  button.addEventListener("click", toggleTheme);
  return button;
}
function installThemeButton() {
  const navs = [
    { element: document.querySelector("#navBarContainerFull .navcon"), id: "hltv-md3-theme-toggle" },
    { element: document.querySelector("#navBarSmartphone"), id: "hltv-md3-theme-toggle-mobile" }
  ];
  navs.forEach(({ element, id }) => {
    if (!element || document.getElementById(id)) return;
    element.append(createThemeToggle(id));
  });
}
export {
  STORAGE_KEY,
  STYLE_ID,
  applyTheme,
  currentTheme,
  createThemeToggle,
  installThemeButton,
  isDark,
  resetSiteBackground,
  styles,
  toggleTheme,
  currentThemeColor, currentThemeColors, applyThemeColors, previewTheme, clearThemePreview, saveThemePreferences
};
