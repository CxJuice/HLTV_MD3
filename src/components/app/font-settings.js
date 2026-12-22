import { bilingual } from '../../core/language.js';
import { applyTypography, readTypography, saveTypography, validFamily } from '../../core/typography.js';
import { createElement } from '../foundation/element.js';
import { createNativeButton } from '../actions/native-button.js';
import { createSelect } from '../inputs/select.js';

const commonFamilies = [
  'Microsoft YaHei UI', 'Microsoft YaHei', 'DengXian', 'SimSun', 'SimHei', 'KaiTi', 'FangSong',
  'PingFang SC', 'Hiragino Sans GB', 'Songti SC', 'Noto Sans CJK SC', 'Noto Serif CJK SC',
  'Source Han Sans SC', 'Source Han Serif SC', 'HarmonyOS Sans SC', 'MiSans',
  'Segoe UI', 'Segoe UI Variable', 'Arial', 'Roboto', 'Inter', 'Helvetica Neue', 'Verdana',
  'Tahoma', 'Trebuchet MS', 'Georgia', 'Times New Roman', 'Consolas', 'Noto Sans', 'Ubuntu'
];
const chineseNames = new Map([
  ['Microsoft YaHei UI', '微软雅黑 UI'], ['Microsoft YaHei', '微软雅黑'], ['DengXian', '等线'],
  ['SimSun', '宋体'], ['SimHei', '黑体'], ['KaiTi', '楷体'], ['FangSong', '仿宋'],
  ['PingFang SC', '苹方'], ['Songti SC', '宋体-简'], ['Hiragino Sans GB', '冬青黑体简体中文'],
  ['Source Han Sans SC', '思源黑体'], ['Source Han Serif SC', '思源宋体']
]);
let available;

// Compare with two different fallback faces. Only probe these common names
// when settings opens, never while building or navigating ordinary pages.
function commonFonts() {
  if (available) return available;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return [];
  const width = stack => {
    ctx.font = '32px ' + stack;
    return ctx.measureText('HLTV Wii 0123 赛事数据').width;
  };
  const bases = ['monospace', 'serif'].map(font => [font, width(font)]);
  available = commonFamilies.filter(name => bases.some(([font, baseline]) =>
    width('"' + name + '", ' + font) !== baseline));
  return available;
}

export function createFontSettings() {
  const saved = readTypography();
  const panel = createElement('div', 'md3-font-settings');
  const row = createElement('div', 'md3-font-row');
  const field = createElement('label', 'md3-font-field');
  const family = createElement('select', 'md3-font-family');
  const label = bilingual('Interface font', '界面字体');
  family.setAttribute('aria-label', label);
  field.append(createElement('span', '', label), family);
  row.append(field);
  const populate = (names, selection) => {
    const options = new Set(names);
    if (selection) options.add(selection);
    const entry = (value, label) => {
      const item = createElement('option', '', label);
      item.value = value;
      return item;
    };
    const automatic = entry('', bilingual('System default', '系统默认'));
    family.replaceChildren(automatic, ...Array.from(options, name =>
      entry(name, bilingual(name, chineseNames.get(name) || name))));
    family.value = selection;
  };
  populate(commonFonts(), saved.family);
  const hint = createElement('p', 'md3-theme-note');
  hint.setAttribute('role', 'status');
  if (typeof window.queryLocalFonts === 'function') {
    const load = createNativeButton({ label: bilingual('All local fonts', '读取本机字体'), className: 'md3-font-load' });
    row.append(load);
    hint.textContent = bilingual('Common fonts are listed. Allow local font access for HLTV to list more.', '已列出常用字体。授权 HLTV 访问本机字体后可查看更多。');
    load.addEventListener('click', async () => {
      load.disabled = true;
      try {
        const fonts = await window.queryLocalFonts();
        if (!panel.isConnected) return;
        const names = [...new Set(fonts.map(font => font.family).filter(name => name && validFamily(name)))];
        if (!names.length) throw new Error('No local fonts');
        names.sort(new Intl.Collator(undefined, { numeric: true }).compare);
        populate(names, family.value);
        hint.textContent = bilingual(names.length + ' font families available.', '已读取 ' + names.length + ' 个字体系列。');
      } catch {
        hint.textContent = bilingual('Local font access unavailable. You can still use the listed fonts.', '未能读取完整列表，仍可使用下拉框中的字体。');
      } finally {
        load.disabled = false;
      }
    });
  } else {
    hint.textContent = bilingual('This browser can only check common fonts.', '当前浏览器仅支持检测常用字体。');
  }
  const option = (name, value, items) => createSelect({
    label: name, ariaLabel: name, value, items: items.map(([value, label]) => ({ value, label }))
  });
  const size = option(bilingual('Text size', '字号'), saved.size, [
    ['compact', bilingual('Compact', '紧凑')], ['standard', bilingual('Standard', '标准')], ['large', bilingual('Large', '较大')]
  ]);
  const weight = option(bilingual('Body weight', '正文字重'), saved.weight, [
    ['400', bilingual('Regular', '常规')], ['500', bilingual('Medium', '中等')], ['600', bilingual('Semibold', '半粗')]
  ]);
  const pair = createElement('div', 'md3-theme-pair');
  pair.append(size, weight);
  const preview = createElement('div', 'md3-font-preview');
  preview.append(createElement('strong', '', bilingual('Match overview', '比赛概览')),
    createElement('span', '', 'Vitality  13 – 9  Spirit'),
    createElement('small', '', bilingual('Map 1  ·  Mirage  ·  Rating 1.24', '第 1 张地图  ·  Mirage  ·  评分 1.24')));
  panel.append(row, hint, pair, preview);
  const value = () => ({ family: family.value, size: size.value, weight: weight.value });
  const update = () => applyTypography(preview, value());
  for (const control of [family, size, weight]) control.addEventListener('change', update);
  applyTypography(preview, saved);
  return {
    panel,
    get open() { return size.open || weight.open; },
    save() { saveTypography(value()); },
    reset() {
      family.value = '';
      size.value = 'standard';
      weight.value = '400';
      update();
    }
  };
}
