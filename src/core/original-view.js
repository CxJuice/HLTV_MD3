import { bilingual } from './language.js';
// An original-view URL is a request, not proof that the visitor agreed.
// Carry consent across one same-tab navigation only, including the exact query and hash.
const consentKey = "hltv-md3-original-once";
const warning = () => bilingual(
  "The theme and filters will be disabled. Ads or betting content may appear.",
  "主题和过滤功能将停用，页面可能会显示广告或菠菜内容。"
);

export function openOriginal(destination, beforeLeave) {
  const url = new URL(destination, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (!window.confirm([bilingual("Open the original HLTV page in this tab?", "将在当前标签页打开 HLTV 原始页面。"), warning(), bilingual("Continue?", "确定继续吗？")].join("\n"))) return;
  url.searchParams.set("hltv-md3-source", "1");
  beforeLeave?.();
  try {
    window.sessionStorage.setItem(consentKey, JSON.stringify({ href: url.href, time: Date.now() }));
  } catch {
    // Storage can be disabled. The destination will ask again in that case.
  }
  window.location.assign(url.href);
}

export function consumeOriginalConsent() {
  try {
    const entry = window.sessionStorage.getItem(consentKey);
    if (!entry) return false;
    window.sessionStorage.removeItem(consentKey);
    const { href, time } = JSON.parse(entry);
    const age = Date.now() - time;
    return href === window.location.href && age >= 0 && age < 60000;
  } catch {
    return false;
  }
}

export { warning as originalWarning };
