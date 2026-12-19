import { installUserscriptStyle } from "../core/styles.js";
function installHomeMediaStyles() {
  if (document.getElementById("hltv-md3-home-media-styles")) return;
  const style = document.createElement("style");
  style.id = "hltv-md3-home-media-styles";
  style.textContent = [
    ".md3-game-module .md3-section-content{padding-top:0}",
    ".md3-module-minigame{display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:12px;width:100%;min-height:64px;padding:8px 12px!important;border:0!important;border-radius:16px!important;background:var(--md-sys-color-surface-container-lowest)!important;color:var(--md-sys-color-on-surface)!important}",
    ".md3-module-minigame .timeline-minigame-header-icon-wrapper{display:flex!important;align-items:center;gap:12px;min-width:0;width:auto;height:auto;color:var(--md-sys-color-on-surface)!important}",
    ".md3-module-minigame .minigame-icon-wrapper{display:grid;place-items:center;width:40px;height:40px;flex:none;border-radius:12px;background:var(--md-sys-color-secondary-container);color:var(--md-sys-color-on-secondary-container)}",
    ".md3-module-minigame svg{width:20px;height:20px}.md3-module-minigame svg path{fill:currentColor!important}",
    ".md3-module-minigame .sidebar-minigames-playnow-btn{display:inline-flex;align-items:center;justify-content:center;min-width:88px;min-height:40px;padding:0 16px;border-radius:999px;background:var(--md-sys-color-primary);color:var(--md-sys-color-on-primary)!important;font-weight:650}"
  ].join("\n");
  installUserscriptStyle(style);
}
export {
  installHomeMediaStyles
};
