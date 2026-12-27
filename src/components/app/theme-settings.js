import { bilingual, language, languagePreference, saveLanguage } from '../../core/language.js';
import { createIcon } from '../foundation/svg.js';
import { navigationState, pageHistory, cancelSameDocumentNavigation } from '../../core/navigation.js';
import { createElement } from '../foundation/element.js';
import { createIconButton } from '../actions/icon-button.js';
import { createButton } from '../actions/button.js';
import { createTextField } from '../inputs/text-field.js';
import { createSelect } from '../inputs/select.js';
import { createFontSettings } from './font-settings.js';
import { installUserscriptStyle } from '../../core/styles.js';
import { resourcesState } from '../../core/resources.js';
import { currentTheme, currentThemeColor, currentThemeColors, previewTheme, clearThemePreview, saveThemePreferences } from '../../core/theme.js';
import { foregroundFor, DEFAULT_THEME_COLOR, DEFAULT_COLORS, normalizeThemeColor, buildThemePalette } from '../../core/theme-palette.js';
import { readStreamVisibility, saveStreamVisibility } from '../../core/stream-settings.js';
import { readFooterVisibility, saveFooterVisibility } from '../../core/footer-settings.js';
import { readBettingVisibility, saveBettingVisibility } from '../../core/betting-settings.js';
import { readFlagSettings, saveFlagSettings } from '../../core/flag-settings.js';
import { createSwitch, setSwitchSelected } from '../selection/switch.js';
import css from './theme-settings.css';

const settingsHash = '#hltv-md3-settings';
let activeSettings = null;

function syncSettingsRoute() {
  if (window.location.hash === settingsHash) {
    openThemeSettings(document.getElementById('hltv-md3-plugin-settings'));
    return true;
  }
  if (!activeSettings) return false;
  activeSettings.finish();
  return true;
}

function openThemeSettings(opener = document.activeElement) {
  if (activeSettings) return activeSettings.page;
  if (navigationState.spaNavigation) cancelSameDocumentNavigation();
  const origin = { title: document.title, scroll: [window.scrollX, window.scrollY] };
  const push = window.location.hash !== settingsHash;
  const style = createElement('style');
  style.id = 'hltv-md3-theme-settings-styles';
  style.textContent = css;
  installUserscriptStyle(style);
  const page = createElement('main', 'md3-theme-settings');
  page.id = 'hltv-md3-theme-settings';
  page.lang = language();
  page.dataset.hltvMd3Ui = 'true';
  page.setAttribute('aria-labelledby', 'hltv-md3-theme-settings-title');
  const top = createElement('div', 'md3-settings-top');
  const back = createButton({ className: 'md3-settings-back', label: bilingual('Back to HLTV', '返回 HLTV') });
  const arrow = createIcon('M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.42-1.41L7.83 13H20v-2Z');
  arrow.slot = 'icon';
  back.prepend(arrow);
  const version = document.documentElement.dataset.hltvMd3Version;
  top.append(back, createElement('span', 'md3-settings-version', 'HLTV Material 3' + (version ? '  ·  v' + version : '')));
  const form = createElement('form', 'md3-settings-form');
  form.noValidate = true;
  const title = createElement('h1', 'md3-spa-route-focus', bilingual('Plugin settings', '插件设置'));
  title.id = 'hltv-md3-theme-settings-title';
  title.tabIndex = -1;
  const toolbar = createElement('header', 'md3-settings-toolbar');
  toolbar.append(title);
  form.append(toolbar);
  page.append(top, form);
  const section = (name, label, path) => {
    const panel = createElement('section', 'md3-settings-section ' + name);
    const heading = createElement('h2', '', label);
    heading.prepend(createIcon(path));
    panel.append(heading);
    return panel;
  };
  const appearance = section('md3-settings-appearance', bilingual('Language and display', '语言与显示'),
    'M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2h-7v2h4v2H7v-2h4v-2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm0 2v11h16V5H4Z');
  const typography = section('md3-settings-typography', bilingual('Typography', '字体与排版'),
    'M2 5h12v3H9.5v12h-3V8H2V5Zm11 5h9v2.5h-3.25V20h-2.5v-7.5H13V10Z');
  const palette = section('md3-settings-palette', bilingual('Theme colors', '主题配色'), 'M12 2a10 10 0 1 0 0 20h1a3 3 0 0 0 2.12-5.12 1 1 0 0 1 .71-1.71H18A4 4 0 0 0 22 11C22 5.9 17.52 2 12 2Zm0 2c4.4 0 8 3.13 8 7a2 2 0 0 1-2 2.17h-2.17a3 3 0 0 0-2.12 5.12A1 1 0 0 1 13 20h-1a8 8 0 1 1 0-16ZM7 10a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Zm3-4a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Zm5 0a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3Z');
  const display = createElement('div', 'md3-settings-panels');
  display.append(appearance, typography, palette);
  form.append(display);
  const colors = currentThemeColors();
  const controls = [];
  function colorField(key, label, value, auto = false) {
    const row = createElement('div', 'md3-theme-fields');
    row.dataset.color = key;
    const picker = createElement('input');
    picker.type = 'color';
    picker.setAttribute('aria-label', bilingual('Choose ', '选择') + label);
    const hex = createTextField({
      label: label + ' HEX', ariaLabel: label + ' HEX', required: !auto, className: 'md3-theme-hex'
    });
    hex.spellcheck = false;
    hex.autocomplete = 'off';
    hex.placeholder = auto ? bilingual('Auto', '自动') : (DEFAULT_COLORS[key] || DEFAULT_THEME_COLOR).toUpperCase();
    hex.value = value || '';
    hex.addEventListener('input', update);
    picker.addEventListener('input', () => { hex.value = picker.value; update(); });
    controls.push({ key, picker, hex, auto });
    row.append(picker, hex);
    return row;
  }
  const primary = colorField('primary', bilingual('Theme color', '主题色'), currentThemeColor());
  const secondary = colorField('secondary', bilingual('Secondary', '辅助色'), colors.secondary, true);
  const tertiary = colorField('tertiary', bilingual('Accent', '点缀色'), colors.tertiary, true);
  const light = colorField('lightBackground', bilingual('Light background', '浅色背景'), colors.lightBackground, true);
  const dark = colorField('darkBackground', bilingual('Dark background', '深色背景'), colors.darkBackground, true);
  const [seedField] = controls;
  const mode = createSelect({ label: bilingual('Display mode', '显示模式'), ariaLabel: bilingual('Display mode', '显示模式'), className: 'md3-theme-mode', value: currentTheme(), items: [
    { value: 'system', label: bilingual('System', '跟随系统') }, { value: 'light', label: bilingual('Light', '浅色') }, { value: 'dark', label: bilingual('Dark', '深色') }
  ] });
  const localeLabel = bilingual('Language', '界面语言');
  const locale = createSelect({
    label: localeLabel, ariaLabel: localeLabel, className: 'md3-settings-language',
    value: languagePreference(), items: [
      { value: 'auto', label: bilingual('Browser language', '跟随浏览器') },
      { value: 'zh-CN', label: '简体中文' }, { value: 'en', label: 'English' }
    ]
  });
  const preferences = createElement('div', 'md3-theme-pair');
  preferences.append(locale, mode);
  const fonts = createFontSettings();
  appearance.append(preferences);
  typography.append(fonts.panel);
  const presets = createElement('div', 'md3-theme-presets'); presets.setAttribute('aria-label', bilingual('Color presets', '预设主题色'));
  for (const [label, color] of [[bilingual('Blue', '蓝色'), DEFAULT_THEME_COLOR], [bilingual('Purple', '紫色'), '#6750a4'], [bilingual('Green', '绿色'), '#008b63'], [bilingual('Orange', '橙色'), '#b85b00'], [bilingual('Rose', '玫红'), '#bd3868'], [bilingual('Teal', '青色'), '#006f84']]) {
    const swatch = createIconButton({ className: 'md3-theme-swatch', ariaLabel: label });
    swatch.title = label;
    swatch.style.setProperty('--md3-swatch-ink', foregroundFor(color, '#ffffff'));
    swatch.append(createIcon('M9 16.17 4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41Z'));
    swatch.style.setProperty('--md3-seed-swatch', color); swatch.dataset.seed = color;
    swatch.addEventListener('click', () => { seedField.hex.value = color; update(); }); presets.append(swatch);
  }
  const accents = createElement('div', 'md3-theme-pair');
  accents.append(secondary, tertiary);
  const backgroundTitle = createElement('div', 'md3-theme-background-title');
  const monochrome = createButton({ className: 'md3-theme-monochrome' });
  backgroundTitle.append(createElement('h3', '', bilingual('Backgrounds', '背景色')), monochrome);
  const backgrounds = createElement('div', 'md3-theme-pair');
  backgrounds.append(light, dark);
  const advanced = createElement('details', 'md3-theme-advanced');
  const summary = createElement('summary', '', bilingual('Custom colors and backgrounds', '自定义配色与背景'));
  const warning = createElement('span', 'md3-theme-warning', bilingual('Check HEX values', '请检查色值'));
  warning.setAttribute('role', 'status');
  warning.hidden = true;
  summary.append(warning);
  const custom = createElement('div', 'md3-theme-custom');
  custom.append(accents,
    createElement('p', 'md3-theme-note', bilingual('Leave secondary and accent colors blank to match the theme color. Brightness adjusts automatically for text contrast.', '辅助色和点缀色留空时跟随主题色。文字对比度不足时会自动调整明暗。')),
    backgroundTitle, backgrounds);
  const preview = createElement('section', 'md3-theme-preview'); preview.setAttribute('aria-label', bilingual('Color preview', '配色预览'));
  advanced.append(summary, custom);
  const samples = createElement('div', 'md3-theme-samples');
  for (const [role, label] of [['primary', bilingual('Primary', '主色')], ['secondary', bilingual('Secondary', '辅助色')], ['tertiary', bilingual('Accent', '点缀色')]]) {
    const sample = createElement('span', '', label);
    const value = createElement('small');
    value.dataset.role = role;
    sample.append(value);
    sample.style.backgroundColor = `var(--md-sys-color-${role})`; sample.style.color = `var(--md-sys-color-on-${role})`; samples.append(sample);
  }
  preview.append(samples);
  palette.append(presets, primary, preview, advanced);
  const content = section('md3-settings-content', bilingual('Site content', '全站内容'),
    'M12 5C6.5 5 2.6 8.4 1 12c1.6 3.6 5.5 7 11 7s9.4-3.4 11-7c-1.6-3.6-5.5-7-11-7Zm0 2c4 0 7 2.2 8.7 5-1.7 2.8-4.7 5-8.7 5s-7-2.2-8.7-5C5 9.2 8 7 12 7Zm0 1.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 1 0 0-7Z');
  const modules = section('md3-settings-modules', bilingual('Home page streams', '首页直播'), 'M3 4h18a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 2v12h18V6H3Zm7 2 6 4-6 4V8Z');
  const visible = readStreamVisibility();
  const addModuleSwitch = (panel, label, description, selected) => {
    const row = createElement('label', 'md3-settings-row');
    const text = createElement('div', 'md3-settings-row-copy');
    text.append(createElement('strong', '', label), createElement('span', '', description));
    const control = createSwitch({ selected, ariaLabel: label });
    row.append(text, control); panel.append(row); return control;
  };
  const flags = readFlagSettings();
  const hideFlags = addModuleSwitch(content, bilingual('Hide flags', '隐藏国旗'), bilingual('Hide flags and country or region labels for teams and players. Team logos stay visible.', '隐藏战队和选手的国旗及国家或地区名称，保留队标。'), flags.hidden);
  const teamLogos = addModuleSwitch(content, bilingual('Use team logos', '使用队标替换国旗'), bilingual('Use team logos in place of flags in matches, results and statistics.', '在赛程、赛果和统计中用队标替换国旗。'), flags.logos);
  const bettingSwitch = addModuleSwitch(content, bilingual('Show betting content', '显示菠菜内容'),
    bilingual('Show betting tabs, odds, analysis and related forum links.', '显示菠菜标签页、赔率、分析和相关论坛链接。'), readBettingVisibility());
  const playerSwitch = addModuleSwitch(modules, bilingual('Now playing', '正在播放'), bilingual('Show the selected stream player.', '显示选中直播的播放区域'), visible.player);
  const directorySwitch = addModuleSwitch(modules, bilingual('Top streams', '热门直播'), bilingual('Show the stream list and filters.', '显示直播列表和筛选选项'), visible.directory);
  const footer = section('md3-settings-footer', bilingual('Page footer', '页面底部'), 'M3 3h18a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm1 2v9h16V5H4Zm0 11v3h16v-3H4Z');
  const footerVisible = readFooterVisibility();
  const shopSwitch = addModuleSwitch(footer, bilingual('HLTV merchandise', 'HLTV 周边商品'), bilingual('Product information and shop links', '商品介绍和购买按钮'), footerVisible.shop);
  const appSwitch = addModuleSwitch(footer, bilingual('HLTV app', 'HLTV App 下载'), bilingual('App information and download links', '应用介绍和应用商店链接'), footerVisible.app);
  const linksSwitch = addModuleSwitch(footer, bilingual('Site and social links', '页脚导航与社交链接'), bilingual('Site information, policies, RSS and social media', '站点信息、政策、RSS 和社交平台入口'), footerVisible.links);
  const panels = createElement('div', 'md3-settings-panels');
  panels.classList.add('md3-settings-switches');
  panels.append(content, modules, footer);
  form.append(panels);
  const actions = createElement('div', 'md3-theme-actions');
  const reset = createButton({ className: 'md3-theme-reset', label: bilingual('Reset to defaults', '恢复默认') });
  const cancel = createButton({ className: 'md3-theme-cancel', label: bilingual('Cancel', '取消') });
  const save = createButton({ className: 'md3-theme-save', label: bilingual('Save', '保存'), variant: 'filled' });
  actions.append(reset, cancel, save); toolbar.append(actions);
  mode.value = currentTheme();
  function update() {
    let valid = true;
    let customError = false;
    for (const { key, hex, auto, picker } of controls) {
      const value = normalizeThemeColor(hex.value);
      const error = !value && !(auto && !hex.value.trim());
      const message = error ? bilingual('Enter a 3- or 6-digit HEX color', '请输入 3 或 6 位 HEX') : '';
      hex.setAttribute('aria-invalid', String(error));
      hex.error = error;
      hex.errorText = message;
      hex.setCustomValidity(message);
      if (error) {
        valid = false;
        if (key !== 'primary') customError = true;
      }
      if (value) picker.value = value;
      if (key !== 'primary') colors[key] = value;
    }
    warning.hidden = !customError;
    save.disabled = !valid;
    if (!valid) return;
    const seed = normalizeThemeColor(seedField.hex.value);
    presets.querySelectorAll('[data-seed]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.seed === seed)));
    previewTheme(seed, mode.value, { ...colors });
    const roleValue = role => document.documentElement.style.getPropertyValue('--md-sys-color-' + role);
    const palette = buildThemePalette(seed, colors);
    monochrome.textContent = colors.lightBackground || colors.darkBackground
      ? bilingual('Use theme backgrounds', '跟随主题背景') : bilingual('Use black and white', '使用黑白背景');
    for (const { key, picker, auto } of controls) {
      if (auto && !colors[key]) picker.value = key.endsWith('Background')
        ? palette[key.startsWith('light') ? 'light' : 'dark']['--md-sys-color-surface'] : roleValue(key);
    }
    for (const value of samples.querySelectorAll('small')) {
      value.textContent = roleValue(value.dataset.role).toUpperCase();
    }
  }
  const media = window.matchMedia('(prefers-color-scheme: dark)');
  const syncMode = () => { if (mode.value === 'system') update(); };
  media.addEventListener('change', syncMode);
  const scope = resourcesState.activePageScope;
  const finish = () => {
    if (activeSettings?.page !== page) return;
    activeSettings = null;
    media.removeEventListener('change', syncMode);
    scope.cleanups.delete(finish);
    page.remove();
    delete document.documentElement.dataset.hltvMd3Settings;
    clearThemePreview();
    if (document.title === settingsTitle) document.title = origin.title;
    if (scope.disposed) return;
    if (opener?.isConnected) opener.focus({ preventScroll: true });
    window.scrollTo({ left: origin.scroll[0], top: origin.scroll[1], behavior: 'instant' });
  };
  let leaving = false;
  const leave = () => {
    if (leaving) return;
    leaving = true;
    if (window.history.state?.hltvMd3SettingsEntry && window.location.hash === settingsHash) {
      window.history.back();
    } else {
      const url = new URL(window.location.href);
      url.hash = '';
      pageHistory.replaceState(window.history.state, '', url.href);
      finish();
    }
  };
  const saveSettings = () => {
    if (leaving || save.disabled || !saveThemePreferences(seedField.hex.value, mode.value, colors)) return;
    saveFlagSettings({ hidden: hideFlags.selected, logos: teamLogos.selected });
    saveBettingVisibility(bettingSwitch.selected);
    saveStreamVisibility({ player: playerSwitch.selected, directory: directorySwitch.selected });
    saveFooterVisibility({ shop: shopSwitch.selected, app: appSwitch.selected, links: linksSwitch.selected });
    fonts.save();
    saveLanguage(locale.value);
    leave();
  };
  mode.addEventListener('change', update);
  monochrome.addEventListener('click', () => {
    for (const { key, hex } of controls) {
      if (key.endsWith('Background')) hex.value = colors.lightBackground || colors.darkBackground ? '' :
        key === 'lightBackground' ? '#ffffff' : '#000000';
    }
    update();
  });
  reset.addEventListener('click', () => {
    for (const { key, hex } of controls) {
      hex.value = key === 'primary' ? DEFAULT_THEME_COLOR : DEFAULT_COLORS[key] || '';
    }
    mode.value = 'system';
    locale.value = 'auto';
    fonts.reset();
    for (const control of [hideFlags, teamLogos]) setSwitchSelected(control, false);
    for (const control of [bettingSwitch, playerSwitch, directorySwitch, shopSwitch, appSwitch, linksSwitch]) {
      setSwitchSelected(control, true);
    }
    update();
  });
  back.addEventListener('click', leave);
  cancel.addEventListener('click', leave);
  save.addEventListener('click', saveSettings);
  form.addEventListener('submit', event => { event.preventDefault(); saveSettings(); });
  page.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && !mode.open && !locale.open && !fonts.open) leave();
  });
  if (push) {
    pageHistory.pushState({ ...window.history.state, hltvMd3SettingsEntry: true, hltvMd3ReturnScroll: origin.scroll }, '', settingsHash);
  } else if (Array.isArray(window.history.state?.hltvMd3ReturnScroll)) {
    origin.scroll = window.history.state.hltvMd3ReturnScroll;
  }
  activeSettings = { page, finish };
  scope.cleanups.add(finish);
  const settingsTitle = document.title = bilingual('Plugin settings · HLTV Material 3', '插件设置 · HLTV Material 3');
  document.documentElement.dataset.hltvMd3Settings = 'true';
  document.body.append(page);
  update();
  window.scrollTo({ left: 0, top: 0, behavior: 'instant' });
  title.focus({ preventScroll: true });
  return page;
}
export { openThemeSettings, syncSettingsRoute };
