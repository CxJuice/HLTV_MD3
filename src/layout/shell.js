import { location } from "../core/navigation.js";
function decorateColumns() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const isMatchesPage = path === "/matches";
  document.querySelectorAll(".colCon").forEach((container) => {
    // Ignore the hidden homepage rail when choosing the native column layout.
    const direct = Array.from(container.children).filter(node => path === "/" || !node.matches(".right2Col"));
    const has = (name) => direct.some((node) => node.classList.contains(name));
    container.classList.toggle("md3-matches-page", isMatchesPage);
    const shell = container.closest(".bgPadding");
    if (shell) shell.classList.toggle("md3-matches-shell", isMatchesPage);
    const hasContent = has("contentCol");
    const layout = hasContent && has("leftCol") && has("rightCol") && has("right2Col") ? "home" : hasContent && direct.some((node) => ["leftCol", "rightCol", "right2Col"].some((name) => node.classList.contains(name))) ? "split" : "single";
    if (container.dataset.hltvMd3Layout !== layout) container.dataset.hltvMd3Layout = layout;
  });
}
function decoratePageFamily() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  let family = path === "/" ? "home" : path.slice(1).split("/")[0] || "home";
  if (path === "/matches") family = "matches";
  else if (/^\/matches\//.test(path)) family = "match-detail";
  else if (/^\/news\//.test(path)) family = "article";
  else if (/^\/team\//.test(path)) family = "team";
  else if (/^\/player\//.test(path)) family = "player";
  else if (/^\/events\//.test(path)) family = "event-detail";
  document.documentElement.dataset.hltvMd3Page = family;
}
function decorateNavigation() {
  const path = location.pathname.replace(/\/+$/, "") || "/";
  const links = Array.from(document.querySelectorAll("#navBarContainerFull .nav-link, #navBarSmartphone a"));
  const matches = [];
  links.forEach((link, index) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    try {
      const linkPath = new URL(href, location.origin).pathname.replace(/\/+$/, "") || "/";
      const matchesPath = linkPath === path || linkPath !== "/" && path.startsWith(`${linkPath}/`) || linkPath === "/" && path.startsWith("/news/");
      if (matchesPath) matches.push({ link, index, linkPath });
    } catch (_) {
    }
  });
  matches.sort((a, b) => b.linkPath.length - a.linkPath.length || a.index - b.index);
  const currentLink = matches[0]?.link || null;
  links.forEach((link) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    const selected = link === currentLink;
    link.classList.toggle("hltv-md3-current", selected);
    if (selected) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}
function decorateEventNavigation(scope = document) {
  const navigations = [];
  if (scope instanceof Element && scope.matches(".event-hub-bottom")) navigations.push(scope);
  navigations.push(...scope.querySelectorAll(".event-hub-bottom"));
  navigations.forEach((navigation) => {
    navigation.querySelectorAll("a[href]").forEach((link) => {
      let selected = false;
      try {
        const target = new URL(link.href, location.href);
        selected = target.pathname.replace(/\/+$/, "") === (location.pathname.replace(/\/+$/, "") || "/") && target.search === location.search;
      } catch (_) {
      }
      link.classList.toggle("hltv-md3-current", selected);
      if (selected) link.setAttribute("aria-current", "page");
      else if (link.getAttribute("aria-current") === "page") link.removeAttribute("aria-current");
    });
  });
}
export {
  decorateColumns,
  decorateEventNavigation,
  decorateNavigation,
  decoratePageFamily
};
