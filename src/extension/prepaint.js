import { bilingual } from '../core/language.js';
// First module in the userscript and also the independent document_start helper.
// Do not import the theme, external resources or custom elements here.
import { RENDER_GATE_STYLES } from "../core/render-gate.js";
import { consumeOriginalConsent, openOriginal, originalWarning } from "../core/original-view.js";
import { revealSecurityChallenge } from "../core/security-challenge.js";
import { SCRIPT_VERSION } from "../core/config.js";
import { isEventOverviewRoute, usesNativeLayout } from "../core/native-routes.js";

const gateId = "hltv-md3-render-gate-style";
const errorId = "hltv-md3-prepaint-error";
const coverId = "hltv-md3-startup-cover";
const failureEvent = "hltv-md3-boot-failed";
let failed = false;

function protect(root) {
  if (root.dataset.hltvMd3Guard === "active") return;
  root.dataset.hltvMd3Guard = "active";
  root.dataset.hltvMd3Prepaint = SCRIPT_VERSION;
  const style = document.createElement("style");
  style.id = gateId;
  style.textContent = RENDER_GATE_STYLES;
  root.append(style);
  root.dataset.hltvMd3Language = bilingual('en', 'zh-CN');
  if (!root.dataset.hltvMd3Theme) {
    root.dataset.hltvMd3Theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  // Watch only the gate and the root's immediate children, never the whole match feed.
  function restoreStyle() {
    if (style.id !== gateId) style.id = gateId;
    if (style.textContent !== RENDER_GATE_STYLES) style.textContent = RENDER_GATE_STYLES;
    if (style.hasAttribute("media")) style.removeAttribute("media");
    if (style.hasAttribute("disabled")) style.removeAttribute("disabled");
    if (style.parentNode !== root) root.append(style);
    if (style.sheet?.disabled) style.sheet.disabled = false;
  }
  const repair = new MutationObserver(restoreStyle);
  repair.observe(root, { childList: true });
  repair.observe(style, { attributes: true, attributeFilter: ["id", "disabled", "media"], childList: true, characterData: true, subtree: true });
  window.addEventListener("pageshow", restoreStyle);

  function showPanel(title, hint, actions) {
    const panel = document.createElement("div");
    panel.id = errorId;
    panel.setAttribute("role", "alert");
    const message = document.createElement("p");
    message.className = "md3-load-error";
    message.textContent = title;
    const detail = document.createElement("p");
    detail.className = "md3-load-hint";
    detail.textContent = hint;
    const controls = document.createElement("div");
    controls.className = "md3-load-actions";
    for (const [label, action] of actions) {
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", action);
      controls.append(button);
    }
    panel.append(message, detail, controls);
    root.append(panel);
    root.dataset.hltvMd3LoaderMounted = "true";
  }

  function allowOriginal() {
    root.dataset.hltvMd3Original = "approved";
    document.getElementById(errorId)?.remove();
    root.dataset.hltvMd3Native = "true";
    document.dispatchEvent(new CustomEvent("hltv-md3-original-approved"));
  }

  const url = new URL(window.location.href);
  const approved = consumeOriginalConsent();
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", revealSecurityChallenge, { once: true });
  else if (revealSecurityChallenge()) return;
  const unfiltered = url.searchParams.get("hltv-md3-source") === "1";
  const nativeLayout = usesNativeLayout(url);
  if (unfiltered || nativeLayout) {
    if (unfiltered && approved) return allowOriginal();
    root.dataset.hltvMd3Original = "pending";
    const hint = unfiltered ? originalWarning() : bilingual(
      "This interactive page uses the original HLTV interface and may show ads or betting content.",
      "此互动页面使用 HLTV 原始界面，可能会显示广告或菠菜内容。"
    );
    showPanel(bilingual("Open the original HLTV page?", "是否打开 HLTV 原始页面？"), hint, [
      [nativeLayout ? bilingual("Back to home", "返回首页") : bilingual("Use Material 3", "使用 Material 3"), () => {
        url.searchParams.delete("hltv-md3-source");
        window.location.replace(nativeLayout ? "/" : url.href);
      }],
      [bilingual("View original page", "查看原始页面"), event => { if (event.isTrusted) allowOriginal(); }]
    ]);
    return;
  }

  // Consent managers may activate these *inert* analytics templates later.
  // Leave executable code, consent itself, structured data and site controllers alone.
  if (document.readyState === "loading" && /^\/(?:events\/\d+|stats|matches|results|ranking|news|team|player|$)(?:\/|$)/.test(url.pathname)) {
    const optional = node => {
      if (node.nodeName !== "SCRIPT" || !["text/plain", "text/plan"].includes(node.type) ||
          !node.matches(".optanon-category-C0002,.optanon-category-C0004")) return;
      if (node.src ? /^(?:https:\/\/www\.hltv\.org\/js\/ht\.js$|https:\/\/resources\.hltv\.org\/hltv-tracking\.js\/|https:\/\/www\.googletagmanager\.com\/gtag\/js\?)/.test(node.src) :
          /\b(?:adm\.pixid|twq|fbq|sdk\.mrf\.io|function gtag\()/.test(node.textContent)) node.remove();
    };
    const head = new MutationObserver(records => {
      if (records[0].target === root) return watch();
      for (const record of records) for (const node of record.addedNodes) optional(node);
    });
    const watch = () => {
      if (!document.head) return;
      head.disconnect();
      head.observe(document.head, { childList: true });
      document.head.querySelectorAll("script").forEach(optional);
    };
    if (document.head) watch();
    else head.observe(root, { childList: true });
    document.addEventListener("DOMContentLoaded", () => {
      head.disconnect();
      // Inline templates may not have had their text yet when inserted.
      document.head?.querySelectorAll("script[type^='text/pla']").forEach(optional);
    }, { once: true });
  }

  // These pages rebuild their columns from markup. Skip laying out
  // the hidden source while the parser and userscript loader are still busy.
  if (document.readyState === 'loading' && (isEventOverviewRoute(url.pathname) || /^\/(?:matches|results|ranking\/teams)?\/?$/.test(url.pathname))) {
    root.dataset.hltvMd3DeferColumns = 'true';
    document.addEventListener('DOMContentLoaded', () => { delete root.dataset.hltvMd3DeferColumns; }, { once: true });
  }

  function recover() {
    if (root.dataset.hltvMd3Native === "true" || root.dataset.hltvMd3SurfaceState === "ready" ||
        document.getElementById(errorId) || document.getElementById(coverId)?.querySelector(".md3-load-error")) return;
    root.dataset.hltvMd3SurfaceState = "error";
    root.dataset.hltvMd3StartupPhase = "error";
    root.classList.remove("hltv-md3-startup-pending");
    showPanel(bilingual("HLTV Material 3 could not start", "插件启动失败"), bilingual("Retry or confirm to view the original page in this tab.", "你可以重试，或确认后在本标签页查看原始内容。"), [
      [bilingual("Retry", "重试"), () => window.location.reload()],
      [bilingual("View original page", "查看原始页面"), () => openOriginal(window.location.href)]
    ]);
  }

  document.addEventListener(failureEvent, recover, { once: true });
  if (failed) recover();
  // Give a missing script 10s. Once the main timer is armed it handles normal
  // timeouts; this second check also covers a crash halfway through mounting.
  window.setTimeout(() => {
    if (root.dataset.hltvMd3SurfaceState === "ready" || root.dataset.hltvMd3Native === "true") return;
    if (!root.hasAttribute("data-hltv-md3-boot")) recover();
    else window.setTimeout(recover, 31000);
  }, 10000);
}

if (document.documentElement) protect(document.documentElement);
else {
  document.addEventListener(failureEvent, () => { failed = true; }, { once: true });
  const observer = new MutationObserver(() => {
    if (!document.documentElement) return;
    observer.disconnect();
    protect(document.documentElement);
  });
  observer.observe(document, { childList: true });
}
