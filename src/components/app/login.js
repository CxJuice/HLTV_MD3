import { bilingual } from '../../core/language.js';
import { installUserscriptStyle } from "../../core/styles.js";
import loginChallenge from "../../layout/login-challenge.css";
import { createButton } from "../actions/button.js";
import { createDialog } from "../communication/dialog.js";
import { createElement } from "../foundation/element.js";
import { openOriginal } from "../../core/original-view.js";
import { pageTimeout, pageClearTimeout, pageListen, resourcesState } from "../../core/resources.js";

const dialogs = ".login-dialog, .forgot-password-dialog";
const retryKey = "hltv-md3-login-retry";
let pending;
let activeDialog;
let challengeStyle;

// A rejected dynamic import stays rejected in this document. Reload on
// explicit retry, carrying only a one-shot request to open the dialog.
function reloadForLogin() {
  try {
    window.sessionStorage.setItem(retryKey, String(Date.now()));
  } catch { /* With storage disabled the visitor can click Sign in again. */ }
  window.location.reload();
}

export function installLogin() {
  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.isComposing || event.defaultPrevented ||
        !activeDialog?.contains(event.target)) return;
    // HLTV ignores keyboard shortcuts in text fields. Use its normal
    // backdrop handler so that its overlay stack and form state are reset.
    const stack = activeDialog.closest("#overlay-stack");
    if (!stack) return;
    event.preventDefault();
    event.stopPropagation();
    stack.click();
  }, true);
  let time;
  try {
    time = Number(window.sessionStorage.getItem(retryKey));
    window.sessionStorage.removeItem(retryKey);
  } catch { return; }
  const age = Date.now() - time;
  const login = document.querySelector(".md3-nav-login");
  if (login && age >= 0 && age < 60000) openLogin(login);
}

// HLTV loads the login module lazily. Only request the native display action,
// never copy its form, inspect fields, or submit it on the user's behalf.
export function openLogin(button) {
  if (pending || syncLoginOverlay()) return;
  const scope = resourcesState.activePageScope;
  let retry, timeout, failure, stopWaiting;
  const finish = () => {
    stopWaiting?.();
    pageClearTimeout(retry);
    pageClearTimeout(timeout);
    if (failure) {
      const dialog = failure;
      failure = null;
      dialog.close().finally(() => dialog.remove());
    }
    button.removeAttribute("aria-busy");
    button.removeAttribute("aria-disabled");
    button.title = "Sign in";
    scope.cleanups.delete(finish);
    pending = null;
  };
  pending = finish;
  scope.cleanups.add(finish);
  button.setAttribute("aria-busy", "true");
  button.setAttribute("aria-disabled", "true");
  button.title = "Opening HLTV sign in…";
  const request = () => {
    if (syncLoginOverlay()) return;
    document.querySelector("#navBarContainerFull .navsignin")?.click();
  };
  // A click before HLTV binds the trigger can be lost. Don't retry once
  // a dialog has appeared, even if the visitor has since dismissed it.
  retry = pageTimeout(request, 1200);
  if (document.readyState !== "complete") {
    stopWaiting = pageListen(window, "load", () => {
      pageClearTimeout(retry);
      retry = pageTimeout(request, 1200);
    }, { once: true });
  }
  timeout = pageTimeout(() => {
    stopWaiting?.();
    pageClearTimeout(retry);
    if (syncLoginOverlay()) return;
    button.removeAttribute("aria-busy");
    const actions = createElement("div");
    actions.append(
      createButton({ label: bilingual("Cancel", "取消"), onClick: finish }),
      createButton({ label: bilingual("Sign in on HLTV", "在原站登录"), onClick: () => {
        const url = new URL(window.location.href);
        url.hash = "md3-open-login";
        openOriginal(url, finish);
      } }),
      createButton({ label: bilingual("Reload and retry", "刷新并重试"), onClick: reloadForLogin })
    );
    failure = createDialog({ className: 'md3-login-error', actions,
      title: bilingual("Sign-in window unavailable", "登录窗口未打开"),
      message: bilingual("HLTV sign-in is not responding. Check your connection and content blocker settings, then try again.", "HLTV 登录组件没有响应。请检查网络或内容拦截设置后重试。") });
    failure.dataset.hltvMd3Ui = "true";
    failure.addEventListener("cancel", event => { event.preventDefault(); finish(); });
    document.body.append(failure);
    failure.show();
  }, 6500);
  request();
}

export function syncLoginOverlay() {
  const overlay = document.getElementById("overlay");
  const dialog = overlay?.querySelector(dialogs);
  if (!dialog) {
    if (overlay?.dataset.hltvMd3Login) {
      delete overlay.dataset.hltvMd3Login;
      delete overlay.dataset.hltvMd3Ui;
    }
    challengeStyle?.remove();
    challengeStyle = null;
    if (activeDialog) document.querySelector(".md3-nav-login")?.focus({ preventScroll: true });
    activeDialog = null;
    return false;
  }
  pending?.();
  if (dialog !== activeDialog) {
    // The provider wrapper has no stable class. Keep its broad div:has()
    // selector out of normal browsing so unrelated UI changes stay cheap.
    if (!challengeStyle?.isConnected) {
      const style = document.createElement("style");
      style.id = "hltv-md3-login-challenge-style";
      style.textContent = loginChallenge;
      challengeStyle = installUserscriptStyle(style);
    }
    activeDialog = dialog;
    overlay.dataset.hltvMd3Login = "true";
    overlay.dataset.hltvMd3Ui = "true";
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-label", dialog.matches(".login-dialog") ? "Sign in" : "Forgot password");
    dialog.setAttribute("aria-modal", "true");
    requestAnimationFrame(() => {
      if (dialog.isConnected && !dialog.contains(document.activeElement)) {
        dialog.querySelector(".loginInput")?.focus({ preventScroll: true });
      }
    });
  }
  return true;
}
