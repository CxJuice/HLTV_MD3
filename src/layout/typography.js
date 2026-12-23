import { PAGE_ROOT_SELECTOR } from '../core/routes.js';
import { installUserscriptStyle } from '../core/styles.js';
import { applyTypography, readTypography } from '../core/typography.js';
import css from './typography.css';

// Material 3 baseline sizes and line heights. Weights and tracking come from
// the foundation sheet. Scale the Material Web controls and page text together.
const scale = {
  'display-large': [57, 64], 'display-medium': [45, 52], 'display-small': [36, 44],
  'headline-large': [32, 40], 'headline-medium': [28, 36], 'headline-small': [24, 32],
  'title-large': [22, 28], 'title-medium': [16, 24], 'title-small': [14, 20],
  'body-large': [16, 24], 'body-medium': [14, 20], 'body-small': [12, 16],
  'label-large': [14, 20], 'label-medium': [12, 16], 'label-small': [11, 16]
};

// HTML heading levels express document structure. A sidebar heading should
// not compete with a page heading or a match result.
const assignments = [
  ['headline-medium', 'h1'],
  ['title-large', 'h2'],
  ['title-medium', 'h3'],
  ['title-small', 'h4'],
  ['body-medium', 'table td, .md3-discussion-body, .md3n-home-hero-description, .md3-settings-hint, .md3-settings-row-copy span, .md3-theme-note, .md3md-format'],
  ['body-large', '.md3-article-body :is(p, li):not(table *, pre *, figcaption *), .md3-settings-row-copy strong, .md3-font-preview span'],
  ['body-small', '.md3n-row-meta, .md3n-home-card-description, .md3m-status-secondary, .md3m-event-meta, .md3-article-byline, .md3a-caption, .md3md-date, .md3md-team-region, .md3-settings-version, .md3-font-preview small, .md3cal-event-date, .md3fant-month-summary'],
  ['label-large', `nav a, [role="tab"], button:not([aria-label],[class*="icon"],[data-icon-only="true"]),
    .md3-nav-link, .md3md-timeline-link, .md3n-module-action, .stats-top-menu-item, .md3-settings-back, .md3-font-load`],
  ['label-medium', 'table th, .md3md-status, .md3md-series-format, .md3md-veto-action, .md3md-timeline-title, .md3n-home-hero-kicker, .md3-font-field > span, .md3cal-kicker'],
  ['label-large', '.signup-field-label, .md3b-event, .md3cal-region'],
  ['title-small', '.md3n-row-news .md3n-row-title, .md3m-team-name, .md3r-team-name, .md3n-match-team-name, .md3n-result-team-name, .md3md-event-link, .md3n-match-group-heading'],
  ['title-medium', `aside .md3n-module-title, .md3-filter-title, .md3md-event-context h2, .md3md-map-name,
    .md3md-map-score, .md3p-data-heading, .md3n-stream-title, .md3-font-preview strong`],
  ['title-large', '.md3md-team-name, .md3m-section-title, .md3r-section-title'],
  ['headline-small', '.md3n-home-hero-title'],
  ['headline-large', '.md3-article-title, #hltv-md3-theme-settings h1'],
  ['headline-medium', '.md3-event-tab-context-title'],
  ['display-medium', '.md3md-series-score']
];

function scaleTokens() {
  const tokens = [];
  for (let size = 10; size <= 24; size++) {
    tokens.push(`--md3-size-${size}:max(11px, calc(${size}px + var(--md3-size-offset)));`);
  }
  for (const [role, [size, height]] of Object.entries(scale)) {
    const prefix = '--md-sys-typescale-' + role;
    tokens.push(`${prefix}-font:var(--md3-font);
      ${prefix}-size:max(11px, calc(${size}px + var(--md3-size-offset)));
      ${prefix}-line-height:calc(${height}px * var(--md3-script-height) + var(--md3-size-offset));`);
    if (role.startsWith('body-')) tokens.push(`${prefix}-weight:var(--md3-body-weight);`);
  }
  return tokens.join('\n');
}

function roleStyle([role, selectors]) {
  const prefix = '--md-sys-typescale-' + role;
  return `& :where(${selectors}){
    font-size:var(${prefix}-size)!important;
    line-height:var(${prefix}-line-height)!important;
    font-weight:var(${prefix}-weight)!important;
    letter-spacing:var(${prefix}-tracking)!important;
  }`;
}

export function installPageTypographyStyles() {
  if (document.getElementById('hltv-md3-typography-styles')) return;
  applyTypography(document.documentElement, readTypography());
  const style = document.createElement('style');
  style.id = 'hltv-md3-typography-styles';
  style.textContent = `html[data-hltv-md3], .md3-font-preview { ${scaleTokens()} }
    @layer md3-typography {
      :where(${PAGE_ROOT_SELECTOR}, #hltv-md3-theme-settings, #hltv-md3-appbar, #hltv-md3-navigation-bar, #hltv-md3-streams-root) {
        ${assignments.map(roleStyle).join('\n')}
      }
    }
    ${css}`;
  installUserscriptStyle(style);
}
