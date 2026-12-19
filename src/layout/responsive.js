import { LAYOUT_TOKENS, contentAsideCss, gridAsideCss, CONTENT_ASIDE_LAYOUTS, GRID_ASIDE_LAYOUTS } from "./contracts.js";
import sharedCss from "../styles/layout/shared.css";
import { PAGE_ROOT_IDS } from "../core/page-state.js";
function responsiveLayoutCss() {
  const t = LAYOUT_TOKENS;
  return `html[data-hltv-md3] {
    --md3-layout-gap:${t.gap}px;
    --md3-layout-main-basis:${t.mainBasis}px;
    --md3-layout-aside-basis:${t.asideBasis}px;
    --md3-layout-aside-min:${t.asideMin}px;
    --md3-layout-home-gap:${t.homeGap}px;
  }
  ${sharedCss}
  ${contentAsideCss()}
  ${gridAsideCss()}
  @media(max-width:${t.stackAt}px) {
    #hltv-md3-streams-root .md3n-streams-layout>* {flex-basis:100%;min-width:0}
  }`;
}
function installResponsivePageLayoutStyles() {
  const id = "hltv-md3-responsive-layout-styles";
  let style = document.getElementById(id);
  if (!style) {
    style = document.createElement("style");
    style.id = id;
    style.textContent = responsiveLayoutCss();
  }
  for (const rootId of [...PAGE_ROOT_IDS, "hltv-md3-streams-root"]) {
    const root = document.getElementById(rootId);
    if (!root) continue;
    root.dataset.md3Page = rootId.replace(/^hltv-md3-|-root$/g, "");
    root.dataset.md3Layout = [...CONTENT_ASIDE_LAYOUTS, ...GRID_ASIDE_LAYOUTS].some((item) => item.rootId === rootId) ? "content-aside" : "custom";
  }
  if (style.parentNode) style.parentNode.removeChild(style);
  (document.head || document.documentElement).append(style);
}
export {
  installResponsivePageLayoutStyles,
  responsiveLayoutCss
};
