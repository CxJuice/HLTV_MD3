import { openLogin } from "./login.js";
import { installAccountMenu } from "./account.js";
import { createIcon } from "../foundation/svg.js";
import { createNativeButton } from "../actions/native-button.js";
import { createAppBar } from "../navigation/app-bar.js";
import { createNavigationBar } from "../navigation/navigation-bar.js";
import { createNavigationDestination } from "../navigation/destination.js";
import { createMenuSurface, createMenuItem, bindMenuToggle } from "../navigation/menu.js";
import { createSearch } from "../inputs/search.js";
import { createElement } from "../foundation/element.js";
import { location } from "../../core/navigation.js";
import { createThemeToggle } from "../../core/theme.js";
import { createButton } from "../actions/button.js";

import { collectNavigationGroups } from './navigation-model.js';
import { createHeaderMenu, appendNavigationGroup } from './navigation-menu.js';
import { pageListen } from "../../core/resources.js";
import { openThemeSettings } from './theme-settings.js';
function installMd3Navigation() {
  if (document.getElementById("hltv-md3-appbar")) return;
  const bar = createAppBar();
  bar.id = "hltv-md3-appbar";
  const brand = createElement("a", "md3-brand");
  brand.href = "/";
  const logoSource = document.querySelector("#navBarContainerFull .small-logo-img");
  const logo = createElement("img", "md3-brand-image");
  logo.addEventListener("error", () => logo.remove(), { once: true });
  logo.src = logoSource?.getAttribute("src") || "/img/static/TopSmallLogo2x.png";
  logo.alt = "HLTV";
  logo.width = 38;
  logo.height = 38;
  brand.append(logo);
  brand.append(createElement("span", "", "HLTV"));
  const nav = createElement("nav", "md3-primary-nav");
  nav.setAttribute("aria-label", "Primary");
  const sourceGroups = collectNavigationGroups(document.querySelector('#navBarContainerFull'), location.href);
  const brain = document.querySelector("#navBarContainerFull a.nav-brain[href]");
  if (brain && !sourceGroups.some(item => item.href === brain.href)) sourceGroups.push({label:"Brain",href:brain.href,items:[]});
  const signup = document.querySelector('#navBarContainerFull a[href="/signup"]');
  if (signup && !sourceGroups.some(group => [group, ...group.items].some(item => item.href === signup.href))) {
    sourceGroups.push({ label: signup.textContent.trim() || "Sign up", href: signup.href, items: [] });
  }
  const currentPath = location.pathname.replace(/\/+$/, "") || "/";
  const matchesGroup = group => [group, ...group.items].some(item => {
    if (!item.href) return false;
    const url = new URL(item.href, location.href);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    return url.origin === location.origin && (currentPath === path || path !== '/' && currentPath.startsWith(path + '/'));
  });
  const primaryDefinitions = [
    { key: "news", label: "News", href: "/", matches: (path) => path === "/" || path === "/news" || path.startsWith("/news/") || path.startsWith("/article/") },
    { key: "matches", label: "Matches", href: "/matches", matches: (path) => path === "/matches" || path.startsWith("/matches/") || /^\/match\/\d+(?:\/|$)/.test(path) },
    { key: "results", label: "Results", href: "/results", matches: (path) => path === "/results" || path.startsWith("/results/") },
    { key: "ranking", label: "Ranking", href: "/ranking/teams", matches: (path) => path === "/ranking" || path.startsWith("/ranking/") || /^\/team\/\d+(?:\/|$)/.test(path) },
    { key: "events", label: "Events", href: "/events", matches: (path) => path === "/events" || path.startsWith("/events/") || path === "/calendar" || path.startsWith("/calendar/") || path === "/major" || path.startsWith("/major/") || /^\/event\/\d+(?:\/|$)/.test(path) },
    { key: "players", label: "Players", href: "/players/archive/active", matches: (path) => path === "/players" || path.startsWith("/players/") || path === "/transfers" || path === "/hall-of-fame" || /^\/(?:hof|player)\/\d+(?:\/|$)/.test(path) },
    { key: "stats", label: "Stats", href: "/stats", matches: (path) => path === "/stats" || path.startsWith("/stats/") },
    { key: "fantasy", label: "Fantasy", href: "/fantasy", matches: (path) => path === "/fantasy" || path.startsWith("/fantasy/") },
    { key: "forum", label: "Forum", href: "/forums", matches: (path) => path === "/forums" || path.startsWith("/forums/") }
  ];
  const normLabel = (value) => String(value || "").replace(/\s+/g, " ").trim().toLocaleLowerCase();
  const primaryGroups = new Set();
  const primaryLinks = primaryDefinitions.map(definition => {
    const group = sourceGroups.find(item => normLabel(item.label) === normLabel(definition.label));
    if (group) primaryGroups.add(group);
    let link, host, controller;
    if (group?.items.length) {
      const dropdown = createHeaderMenu(group, definition.key, location.href);
      link = dropdown.trigger; host = dropdown.host; controller = dropdown.controller;
    } else {
      link = createNavigationDestination({ label: definition.label, className: 'md3-nav-link', href: group?.href || definition.href });
      host = link;
    }
    link.dataset.navKey = definition.key;
    nav.append(host);
    return { definition, group, link, controller };
  });
  const activePrimary = primaryDefinitions.find((item) => item.matches(currentPath)) || primaryLinks.find(({ group }) => group && matchesGroup(group))?.definition || null;
  const compactDesktopNav = window.matchMedia("(min-width: 761px) and (max-width: 1399px)");
  const desktopMore = createHeaderMenu({ label: 'More', items: [] }, 'desktop-more', location.href);
  const desktopMoreButton = desktopMore.trigger;
  desktopMore.menu.classList.add('md3-nav-panel-more');
  nav.append(desktopMore.host);
  const actions = createElement("div", "md3-bar-actions");
  const themeToggle = document.getElementById("hltv-md3-theme-toggle") || createThemeToggle("hltv-md3-theme-toggle");
  themeToggle.classList.add("md3-icon-button");
  const settingsButton = createNativeButton({ className: "md3-icon-button md3-plugin-settings", ariaLabel: "Plugin settings" });
  settingsButton.id = "hltv-md3-plugin-settings";
  settingsButton.title = "Plugin settings";
  settingsButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.07-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.61-.22l-2.39.96a7.2 7.2 0 0 0-1.63-.94l-.36-2.54A.49.49 0 0 0 13.88 2h-3.76a.49.49 0 0 0-.49.42L9.27 4.96c-.59.23-1.14.55-1.63.94l-2.39-.96a.5.5 0 0 0-.61.22L2.72 8.48a.5.5 0 0 0 .12.64l2.03 1.58a6.3 6.3 0 0 0 0 1.88l-2.03 1.58a.5.5 0 0 0-.12.64l1.92 3.32c.12.21.37.3.61.22l2.39-.96c.49.39 1.04.71 1.63.94l.36 2.54c.04.24.24.42.49.42h3.76c.25 0 .45-.18.49-.42l.36-2.54c.59-.23 1.14-.55 1.63-.94l2.39.96c.24.09.49 0 .61-.22l1.92-3.32a.5.5 0 0 0-.12-.64l-2.02-1.58ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z"/></svg>';
  settingsButton.addEventListener("click", () => openThemeSettings(settingsButton));
  actions.append(themeToggle, settingsButton);
  const searchForm = createSearch({ label: "Search HLTV", placeholder: "Search HLTV", className: "md3-search" });
  const narrowSearch = window.matchMedia("(max-width:370px)");
  const sizeSearch = () => {
    searchForm.firstElementChild.placeholder = narrowSearch.matches ? "Search" : "Search HLTV";
  };
  sizeSearch();
  pageListen(narrowSearch, "change", sizeSearch);
  actions.prepend(searchForm);
  bar.append(brand, nav, actions);
  document.body.prepend(bar);
  const mobile = createNavigationBar();
  mobile.id = "hltv-md3-navigation-bar";
  mobile.setAttribute("aria-label", "Mobile primary");
  const destinations = [
    ["News", "/", "M4 5h16v2H4zm0 4h16v10H4zm2 2v6h12v-6z"],
    ["Matches", "/matches", "M7 2h2v2h6V2h2v2h3v18H4V4h3zm-1 8v10h12V10zm2 2h3v3H8zm5 0h3v3h-3z"],
    ["Results", "/results", "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm-1 5h2v6l4 2-1 1.7-5-2.7z"],
    ["Ranking", "/ranking/teams", "M5 3h4v18H5zm5 6h4v12h-4zm5-4h4v16h-4z"],
    ["Events", "/events", "M7 2h2v2h6V2h2v2h3v18H4V4h3zm-1 8v10h12V10zm2 2h3v3H8zm5 0h3v3h-3z"]
  ];
  destinations.forEach(([label, href, icon]) => {
    const link = createElement("a", "md3-mobile-link");
    link.href = href;
    link.setAttribute("aria-label", label);
    const path = location.pathname.replace(/\/+$/, "") || "/";
    if (href === "/" && (path === "/" || path.startsWith("/news/")) || href !== "/" && (path === href || path.startsWith(href + "/"))) {
      link.setAttribute("aria-current", "page");
    }
    link.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icon + '"/></svg>';
    link.append(createElement("span", "", label));
    mobile.append(link);
  });
  const more = createElement("div", "md3-mobile-more");
  const moreButton = createNativeButton({ className: "md3-mobile-link md3-mobile-more-trigger", label: void 0 });
  moreButton.type = "button";
  moreButton.setAttribute("aria-label", "More destinations");
  moreButton.setAttribute("aria-haspopup", "true");
  moreButton.setAttribute("aria-expanded", "false");
  moreButton.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg>';
  moreButton.append(createElement("span", "", "More"));
  const moreMenu = createMenuSurface({ id: "hltv-md3-mobile-more-menu", label: "More destinations", className: "md3-material-menu" });
  moreMenu.id = "hltv-md3-mobile-more-menu";
  moreMenu.setAttribute("aria-label", "More destinations");
  moreButton.setAttribute("aria-controls", moreMenu.id);
  installAccountMenu(actions, () => {
    const login = createNativeButton({ className: "md3-nav-login", ariaLabel: "Sign in" });
    login.title = "Sign in";
    login.setAttribute("aria-haspopup", "dialog");
    login.append(createIcon("M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-4.42 0-8 1.79-8 4v2h16v-2c0-2.21-3.58-4-8-4Z"), createElement("span", "", "Sign in"));
    login.addEventListener("click", () => {
      desktopMore.controller.close();
      moreMenu.open = false;
      openLogin(login);
    });
    return login;
  });
  const extras = sourceGroups.filter(group => !primaryGroups.has(group));
  const desktopExtraMatches = [];
  const moreGroups = [
    ...primaryLinks.filter(({ definition }) => ['players', 'stats', 'fantasy', 'forum'].includes(definition.key)).map(({ definition, group }) => ({ group: group || { label: definition.label, href: definition.href, items: [] }, playerGroup: definition.key === "players", overflow: true })),
    ...extras.map(group => ({ group, overflow: false }))
  ];
  const moreLink = item => {
    const link = createButton({ variant: "text", href: item.href, className: "md3-nav-panel-link" });
    link.append(createElement("span", "md3-nav-more-label", item.label));
    return link;
  };
  const directLinks = [];
  moreGroups.forEach(({ group, overflow, playerGroup }) => {
    if (!overflow && !group.items.length) {
      directLinks.push(group);
      if (matchesGroup(group)) desktopExtraMatches.push(group);
      return;
    }
    const section = createElement('section', 'md3-nav-more-column' + (overflow ? ' md3-nav-more-overflow-link' : ''));
    if (/^(betting|casino hub)$/i.test(group.label)) section.setAttribute("data-md3-betting", "");
    if (playerGroup) section.classList.add("md3-nav-player-extra");
    const items = group.items.length ? (group.href && !group.items.some(item => item.href === group.href) ? [{ label: group.label + ' overview', href: group.href }, ...group.items] : group.items) : [group];
    if (items.length > 6) section.classList.add('md3-nav-more-column-long');
    if (group.items.length) section.append(createElement('div', 'md3-nav-more-heading', group.label));
    items.forEach(item => section.append(moreLink(item)));
    desktopMore.links.append(section);
    if (!overflow && matchesGroup(group)) desktopExtraMatches.push(group);
  });
  const directSection = createElement('section', 'md3-nav-more-column');
  directSection.append(createElement('div', 'md3-nav-more-heading', 'Explore'));
  directLinks.forEach(item => directSection.append(moreLink(item)));
  if (directLinks.length) desktopMore.links.append(directSection);
  const narrowNav = window.matchMedia("(min-width:761px) and (max-width:950px)");
  const updatePrimarySelection = () => {
    const useOverflowMenu = (narrowNav.matches && activePrimary?.key === "players") || compactDesktopNav.matches && activePrimary && ["stats", "fantasy", "forum"].includes(activePrimary.key);
    primaryLinks.forEach(({ definition, link, controller }) => {
      if (compactDesktopNav.matches && ['stats', 'fantasy', 'forum'].includes(definition.key)) controller?.close();
      if (activePrimary === definition && !useOverflowMenu) link.setAttribute("aria-current", "page");
      else link.removeAttribute("aria-current");
    });
    desktopMoreButton.removeAttribute("aria-current");
    desktopMoreButton.removeAttribute("data-has-current");
    if (useOverflowMenu || !activePrimary && desktopExtraMatches.length) {
      desktopMoreButton.setAttribute("aria-current", "page");
      desktopMoreButton.dataset.hasCurrent = "true";
    }
  };
  updatePrimarySelection();
  pageListen(narrowNav, "change", updatePrimarySelection);
  pageListen(compactDesktopNav, "change", updatePrimarySelection);

  // Mobile retains every submenu, including categories also present on the bar.
  const mobileDirect = new Set(destinations.map(([, href]) => new URL(href, location.href).href));
  sourceGroups.filter(group => group.items.length || !mobileDirect.has(group.href)).forEach(group => {
    appendNavigationGroup(moreMenu, group, location.href);
    if (matchesGroup(group) && !['news', 'matches', 'results', 'ranking', 'events'].includes(activePrimary?.key)) moreButton.setAttribute('aria-current', 'page');
  });

  more.append(moreButton, moreMenu);
  if (moreMenu.childElementCount) mobile.append(more);
  
  
  bindMenuToggle({ trigger: moreButton, menu: moreMenu, container: more });
  document.body.prepend(mobile);
}
export {
  installMd3Navigation
};
