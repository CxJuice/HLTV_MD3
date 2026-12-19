import { PAGE_ROOT_SELECTOR } from "../core/routes.js";
import { installUserscriptStyle } from "../core/styles.js";
function installPageTypographyStyles() {
  if (document.getElementById("hltv-md3-typography-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-typography-styles";
  style.textContent = String.raw`

      :is(${PAGE_ROOT_SELECTOR}) h1{font-size:var(--md-sys-typescale-headline-large-size)!important;font-weight:var(--md-sys-typescale-headline-large-weight)!important;line-height:var(--md-sys-typescale-headline-large-line-height)!important;letter-spacing:var(--md-sys-typescale-headline-large-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) h2{font-size:var(--md-sys-typescale-title-large-size)!important;font-weight:var(--md-sys-typescale-title-large-weight)!important;line-height:var(--md-sys-typescale-title-large-line-height)!important;letter-spacing:var(--md-sys-typescale-title-large-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) h3{font-size:var(--md-sys-typescale-title-medium-size)!important;font-weight:var(--md-sys-typescale-title-medium-weight)!important;line-height:var(--md-sys-typescale-title-medium-line-height)!important;letter-spacing:var(--md-sys-typescale-title-medium-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) h4{font-size:var(--md-sys-typescale-title-small-size)!important;font-weight:var(--md-sys-typescale-title-small-weight)!important;line-height:var(--md-sys-typescale-title-small-line-height)!important;letter-spacing:var(--md-sys-typescale-title-small-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) table th{font-size:var(--md-sys-typescale-label-small-size)!important;font-weight:var(--md-sys-typescale-label-small-weight)!important;line-height:var(--md-sys-typescale-label-small-line-height)!important;letter-spacing:var(--md-sys-typescale-label-small-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) table td{font-size:var(--md-sys-typescale-body-medium-size)!important;font-weight:var(--md-sys-typescale-body-medium-weight)!important;line-height:var(--md-sys-typescale-body-medium-line-height)!important;letter-spacing:var(--md-sys-typescale-body-medium-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) nav a,:is(${PAGE_ROOT_SELECTOR}) [role='tab']{font-size:var(--md-sys-typescale-label-large-size)!important;font-weight:var(--md-sys-typescale-label-large-weight)!important;line-height:var(--md-sys-typescale-label-large-line-height)!important;letter-spacing:var(--md-sys-typescale-label-large-tracking)!important}

      :is(${PAGE_ROOT_SELECTOR}) button:not([aria-label]):not([class*='icon']):not([data-icon-only='true']){font-size:var(--md-sys-typescale-label-large-size)!important;font-weight:var(--md-sys-typescale-label-large-weight)!important;line-height:var(--md-sys-typescale-label-large-line-height)!important;letter-spacing:var(--md-sys-typescale-label-large-tracking)!important}

    `;
  installUserscriptStyle(style);
}
export {
  installPageTypographyStyles
};
