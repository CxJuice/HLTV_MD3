import { createNativeButton } from "../actions/native-button.js";
import { createIcon } from "../foundation/svg.js";
import { PageMutationObserver, pageListen } from "../../core/resources.js";

export const accountSelector = "#navBarContainerFull .user-wrap:has(#popupsettings #signout-link)";
const profileSelector = "#popupsettings .nav-popup-header a.right[href]";
const glyphs = {
  popupsettings: "M19 12H5m6-6-6 6 6 6",
  popupnotification: "M4 17h16l-2-3V9a6 6 0 0 0-12 0v5l-2 3ZM10 20a2.5 2.5 0 0 0 4 0M12 3V2",
  popupinbox: "M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm-2 2 9 6 9-6",
  profile: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4.5 20a7.5 6 0 0 1 15 0Z",
  groups: "M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM2.5 19a7 5.5 0 0 1 14 0M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 3.5 5",
  verify: "M12 2 4 5v6c0 5 4 9 8 11 4-2 8-6 8-11V5L12 2Zm-4 10 3 3 5-6",
  preferences: "M3 7h3m6 0h9M3 17h9m6 0h3M12 7a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM18 17a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  logout: "M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5m0-8h11m-5-5 5 5-5 5"
};

// The wrapper survives SPA commits. Decorate its original links once.
function decorateSettings(panel, initial) {
  const settings = panel.querySelector("#popupsettings");
  settings.querySelector(profileSelector)?.setAttribute("data-initial", initial);
  for (const [selector, key] of [
    ['a[href$="/profile/settings"]', "profile"], ["a.nav-popup-verify", "verify"],
    ['a[href$="/groups"]', "groups"], ["#signout-link", "logout"]
  ]) {
    const link = settings.querySelector(selector);
    if (!link || link.dataset.md3AccountRow) continue;
    link.dataset.md3AccountRow = key;
    const title = link.querySelector(".a-default");
    if (key === "profile" && title?.textContent.trim() === "Profile") title.textContent = "Profile settings";
    link.prepend(createIcon(glyphs[key], { className: "md3-account-icon" }));
  }
  const options = settings.querySelectorAll(":scope > .nav-popup-elm:not(:has(a)), :scope > .match-filter-menu");
  if (!options.length) return;
  let toggle = settings.querySelector(".md3-account-options");
  if (!toggle) {
    toggle = createNativeButton({ className: "md3-account-options", label: "Preferences" });
    toggle.prepend(createIcon(glyphs.preferences, { className: "md3-account-icon" }));
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
    });
    options[0].before(toggle);
  }
  options.forEach(node => node.classList.add("md3-account-option"));
}

export function accountProfile(root) {
  return root.querySelector(accountSelector)?.querySelector(profileSelector)?.getAttribute("href") || "";
}

// Keep the live HLTV controls and their panels together. The site owns fetching
// messages, updating unread counts, saving preferences and signing out.
export function installAccountMenu(actions, createLogin) {
  const navbar = document.getElementById("navBarContainerFull");
  if (!navbar) return;
  let current, identity, dispose;
  function sync() {
    const panel = navbar.querySelector(accountSelector);
    const source = panel || navbar.querySelector(".navsignin");
    const link = panel?.querySelector(profileSelector);
    const key = link && link.getAttribute("href") + link.textContent;
    if (current === source && identity === key) return;
    dispose?.();
    current = source;
    identity = key;
    // Avoid a :has() followed by an unqualified descendant in the site-wide CSS.
    navbar.toggleAttribute("data-md3-account-mounted", !!panel);
    if (panel) {
      dispose = mountAccount(actions, panel);
    } else if (source) {
      const login = createLogin();
      actions.append(login);
      dispose = () => login.remove();
    } else {
      dispose = null;
    }
  }
  sync();
  // A sign-in may replace just the header, without loading a new document.
  new PageMutationObserver(sync).observe(navbar, { childList: true, subtree: true });
}

function mountAccount(actions, panel) {
  const cleanups = [];
  const listen = (...args) => cleanups.push(pageListen(...args));
  const profile = panel.querySelector(profileSelector);
  const name = profile?.textContent.trim() || "Account";
  const trigger = createNativeButton({
    className: "md3-account-trigger", ariaLabel: "Account · " + name,
    label: Array.from(name)[0].toUpperCase()
  });
  trigger.title = name;
  decorateSettings(panel, trigger.textContent);
  panel.id ||= "hltv-md3-account-panel";
  trigger.setAttribute("aria-controls", panel.id);
  trigger.setAttribute("aria-expanded", "false");
  panel.classList.add("md3-account-panel");
  panel.setAttribute("role", "region");
  panel.setAttribute("aria-label", "HLTV account");
  actions.append(trigger);

  const tabs = [
    [".navdown", "popupsettings", "Account"],
    [".navbell", "popupnotification", "Notifications"],
    [".navenv", "popupinbox", "Inbox"]
  ].map(([selector, id, label]) => ({
    control: panel.querySelector(":scope > " + selector), popup: panel.querySelector("#" + id), label
  })).filter(tab => tab.control && tab.popup);

  function select(current) {
    panel.scrollTop = 0;
    for (const { control, popup } of tabs) {
      const active = current === control;
      if (active) panel.dataset.md3AccountView = popup.id;
      control.setAttribute("aria-expanded", String(active));
      popup.classList.toggle("md3-account-active", active);
    }
  }
  function close(restoreFocus = false) {
    if (!panel.hasAttribute("data-md3-account-open")) return;
    delete panel.dataset.md3AccountOpen;
    delete panel.dataset.md3AccountView;
    delete panel.dataset.hltvMd3Ui;
    trigger.setAttribute("aria-expanded", "false");
    select(null);
    if (restoreFocus) trigger.focus({ preventScroll: true });
  }
  close();
  for (const { control, popup, label } of tabs) {
    control.tabIndex = 0;
    control.setAttribute("role", "button");
    control.setAttribute("aria-label", label);
    control.setAttribute("aria-controls", popup.id);
    control.setAttribute("aria-expanded", "false");
    control.title = label;
    listen(control, "click", event => {
      select(control);
      if (event.detail === 0 && popup.id === "popupsettings") profile?.focus({ preventScroll: true });
    }, true);
    listen(control, "keydown", event => {
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        const visible = tabs.filter(tab => tab.control.getClientRects().length);
        const index = visible.findIndex(tab => tab.control === control);
        const next = index + (event.key === "ArrowRight" ? 1 : -1);
        visible[(next + visible.length) % visible.length]?.control.focus();
        return;
      }
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      control.click();
    });
  }
  function reflectUnread() {
    let unread = false;
    for (const { control, label, popup } of tabs) {
      if (!control.querySelector(".md3-account-icon")) {
        control.prepend(createIcon(glyphs[popup.id], { className: "md3-account-icon" }));
      }
      if (control.matches(".navdown")) continue;
      const count = Number(control.textContent.match(/\d+/)?.[0] || 0);
      if (count) unread = true;
      control.dataset.count = count ? (count > 99 ? "99+" : String(count)) : "";
      control.setAttribute("aria-label", count ? label + " (" + count + ")" : label);
    }
    trigger.toggleAttribute("data-unread", unread);
    trigger.setAttribute("aria-label", "Account · " + name + (unread ? " · Unread" : ""));
  }
  const counts = new PageMutationObserver(reflectUnread);
  for (const { control } of tabs) counts.observe(control, { childList: true, characterData: true, subtree: true });
  reflectUnread();

  trigger.addEventListener("click", event => {
    if (panel.hasAttribute("data-md3-account-open")) return close();
    document.dispatchEvent(new CustomEvent("md3-menu-open", { detail: { menu: panel } }));
    trigger.setAttribute("aria-expanded", "true");
    panel.dataset.hltvMd3Ui = "true";
    panel.dataset.md3AccountOpen = "";
    // Opening the account must not read notifications or inbox messages.
    const settings = tabs.find(tab => tab.popup.id === "popupsettings");
    select(settings?.control);
    if (event.detail === 0) panel.querySelector(".navbell, .navenv, .nav-popup-header a.right")?.focus({ preventScroll: true });
  });
  listen(document, "md3-menu-open", event => { if (event.detail?.menu !== panel) close(); });
  listen(document, "click", event => {
    if (!trigger.contains(event.target) && !panel.contains(event.target)) close();
  }, true);
  listen(document, "focusin", event => {
    if (!panel.contains(event.target) && event.target !== trigger) close();
  });
  listen(document, "keydown", event => { if (event.key === "Escape") close(true); });
  listen(window, "pagehide", () => close());
  return () => {
    close();
    counts.disconnect();
    cleanups.forEach(remove => remove());
    panel.classList.remove("md3-account-panel");
    trigger.remove();
  };
}
