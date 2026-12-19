import { location } from "./core/navigation.js";
import { usesNativeDocument } from "./core/routes.js";
import { SCRIPT_VERSION } from "./core/config.js";
import css0 from "./styles/main/styles.css";
import nativeControls from "./styles/main/native-controls.css";
import { startupState, startupPageKey, routeRootIsReadyForStartupCover, releaseStartupCover, beginStartupCover } from "./core/startup.js";
import { install } from "./core/install.js";
import { applyTheme } from './core/theme.js';
import { installTeamLogoContrast } from './components/media/team-logo.js';
import { installBettingVisibility } from './core/betting-settings.js';
import { installFlagVisibility } from './core/flag-settings.js';
import { isSecurityChallenge } from './core/security-challenge.js';
function startHltvMaterial3() {
  if (!document.documentElement) {
    const observer = new MutationObserver(() => {
      if (!document.documentElement) return;
      observer.disconnect();
      startHltvMaterial3();
    });
    observer.observe(document, { childList: true, subtree: true });
    return;
  }
  const ENABLE_HLTV_MATERIAL_3 = true;
  const params = new URLSearchParams(location.search);
  const originalView = params.get("hltv-md3-source") === "1";
  if (ENABLE_HLTV_MATERIAL_3 && !originalView) {
    installFlagVisibility();
    installBettingVisibility();
  }
  // Theater is a standalone live app. It never mounts the normal page columns.
  const theater = /^\/live\/?$/.test(location.pathname) && params.get("fullscreen") === "1";
  if (ENABLE_HLTV_MATERIAL_3 && !originalView && !theater && !usesNativeDocument(location.pathname)) installTeamLogoContrast();
  if (!ENABLE_HLTV_MATERIAL_3 || usesNativeDocument(location.pathname) || theater || originalView) {
    const allowNative = () => {
      if (!document.documentElement) return false;
      document.documentElement.dataset.hltvMd3Native = "true";
      if (ENABLE_HLTV_MATERIAL_3 && !originalView && !document.getElementById("hltv-md3-native-rail")) {
        // HLTV positions its secondary rail outside the centered content column.
        // Constrain just that rail to the space remaining in the right margin.
        const railStyle = document.createElement("style");
        railStyle.id = "hltv-md3-native-rail";
        railStyle.textContent = `html[data-hltv-md3-native] .bgPadding > .bg-sidebar.right {
          left:100%; right:auto; width:clamp(0px,50vw - 50%,168px);
          box-sizing:border-box; overflow:clip;
        }
        html[data-hltv-md3-native] .bgPadding > .bg-sidebar.right > .secondary-sidebar-container {margin-inline-start:8px}
        @media(max-width:760px) {
          html[data-hltv-md3-native] .live.theater,
          html[data-hltv-md3-native] .live.theater #LiveApplication,
          html[data-hltv-md3-native] .live.theater #LiveApplication .grid-container {
            width:100%!important; height:100dvh!important; max-height:none!important; aspect-ratio:auto!important;
          }
          html[data-hltv-md3-native] .live.theater #LiveApplication .grid-container {
            grid-template-columns:minmax(0,1fr);
            grid-template-rows:auto minmax(0,1fr) auto;
            grid-template-areas:"stream" "matches" "sponsor";
          }
          html[data-hltv-md3-native] .live.theater #LiveApplication .matches-container {min-width:0;width:100%;box-sizing:border-box}
        }`;
        if (/^\/(?:sticker\/|valve-ranking\/teams\/event\/|skins\/(?:cases|player)(?:\/|$))/.test(location.pathname)) railStyle.textContent += nativeControls;
        (document.head || document.documentElement).append(railStyle);
      }
      return true;
    };
    // Deep-link only to native display actions, never to a submission.
    if (originalView) {
      const action = new Map([["#md3-open-login",".navsignin"],["#md3-bracket-picks",".toggle-bracket-predict"],["#md3-group-picks",".toggle-group-predict"]]).get(location.hash);
      if (action) {
        let retries = 40;
        const show = () => {
          const trigger = document.querySelector(action);
          const bracket = action === ".toggle-bracket-predict" && document.querySelector(".slotted-bracket-placeholder");
          // HLTV mounts the bracket and attaches the toggle after window.load.
          if ((!trigger || (bracket && !bracket.childElementCount)) && retries-- > 0) {
            window.setTimeout(show, 250);
            return;
          }
          if (!trigger) return;
          if (!trigger.classList.contains("enabled")) trigger.click();
          if (action !== ".navsignin") trigger.scrollIntoView({block:"center"});
        };
        if (document.readyState === "complete") show();
        else window.addEventListener("load", show, {once:true});
      }
    }
    if (!allowNative()) {
      const observer = new MutationObserver(() => {
        if (allowNative()) observer.disconnect();
      });
      observer.observe(document, { childList: true, subtree: true });
    }
    return;
  }
  applyTheme();
  const eventFilterFlowId = "hltv-md3-events-filter-flow";
  let eventFilterFlow = document.getElementById(eventFilterFlowId);
  if (!eventFilterFlow) {
    eventFilterFlow = document.createElement("style");
    eventFilterFlow.id = eventFilterFlowId;
    document.documentElement.append(eventFilterFlow);
  }
  eventFilterFlow.dataset.version = SCRIPT_VERSION;
  eventFilterFlow.textContent = css0;
  if (document.documentElement.hasAttribute("data-hltv-md3-engine")) return;
  document.documentElement.dataset.hltvMd3Engine = SCRIPT_VERSION;
  window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    startupState.startupNavigationTarget = startupPageKey();
    if (routeRootIsReadyForStartupCover()) releaseStartupCover();
    else beginStartupCover();
  });
  beginStartupCover();
  let challengeDetected = false;
  const revealSecurityChallenge = () => {
    if (challengeDetected || !isSecurityChallenge(document)) return challengeDetected;
    challengeDetected = true;
    document.documentElement.dataset.hltvMd3Native = 'true';
    document.documentElement.classList.remove('hltv-md3-startup-pending');
    document.getElementById('hltv-md3-startup-cover')?.remove();
    document.getElementById('hltv-md3-prepaint-error')?.remove();
    if (startupState.startupCoverTimeout) window.clearTimeout(startupState.startupCoverTimeout);
    startupState.startupCoverTimeout = 0;
    if (document.body?.style.backgroundColor === 'var(--md-sys-color-surface)') document.body.style.removeProperty('background-color');
    if (document.body?.style.backgroundImage === 'none') document.body.style.removeProperty('background-image');
    return true;
  };
  const challengeObserver = new MutationObserver(revealSecurityChallenge);
  challengeObserver.observe(document.documentElement, { childList: true, subtree: true });
  const installWhenReady = () => {
    const challenge = revealSecurityChallenge();
    challengeObserver.disconnect();
    if (!challenge) install();
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", installWhenReady, { once: true });
  else installWhenReady();
}
startHltvMaterial3();
export {
  startHltvMaterial3
};
