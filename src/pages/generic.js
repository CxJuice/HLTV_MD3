import { prepareContactPage } from "../components/hltv/generic/contact.js";
import { createPageRoot, createPageLayout } from "../layout/page-root.js";
import { normalizeRoutePath } from "../core/routes.js";
import { commitStartupPageRender } from "../core/startup.js";
import { location } from "../core/navigation.js";
import { pageClearTimeout, pageTimeout } from "../core/resources.js";
import { genericState } from "../components/hltv/generic/state.js";
import { restorePreservedTypeaheadWidgets, genericRefreshBoundSources } from "../core/page-state.js";
import { installGenericPageStyles } from "../components/hltv/generic/styles.js";
import { createElement } from "../components/foundation/element.js";
import { buildSiteSearch } from "../components/hltv/generic/search.js";
import { buildGenericColumnContent } from "../components/hltv/generic/column-content.js";
import { buildFantasyRules } from "../components/hltv/fantasy/rules.js";
function queueGenericPageRefresh(route = normalizeRoutePath(location.pathname)) {
  if (document.querySelector("#hltv-md3-generic-root.md3-account-page")) return;
  pageClearTimeout(genericState.genericPageRefreshTimer);
  genericState.genericPageRefreshTimer = pageTimeout(() => {
    genericState.genericPageRefreshTimer = 0;
    if (normalizeRoutePath(location.pathname) !== route) return;
    const previousRoot = document.getElementById("hltv-md3-generic-root");
    if (!previousRoot || previousRoot.dataset.hltvMd3Route !== route) return;
    const columns = previousRoot.closest(".colCon");
    const focusable = Array.from(previousRoot.querySelectorAll("input,textarea,select,button"));
    const activeIndex = focusable.indexOf(document.activeElement);
    const activeControl = activeIndex >= 0 ? focusable[activeIndex] : null;
    const selection = activeControl && "selectionStart" in activeControl ? [activeControl.selectionStart, activeControl.selectionEnd, activeControl.selectionDirection] : null;
    const scroll = [window.scrollX, window.scrollY];
    restorePreservedTypeaheadWidgets(previousRoot);
    previousRoot.remove();
    columns?.classList.remove("md3x-mounted");
    rebuildGenericContentPage();
    commitStartupPageRender();
    const nextRoot = document.getElementById("hltv-md3-generic-root");
    const nextControl = activeIndex >= 0 ? nextRoot?.querySelectorAll("input,textarea,select,button")[activeIndex] : null;
    if (nextControl) {
      nextControl.focus({ preventScroll: true });
      if (selection && typeof nextControl.setSelectionRange === "function") {
        try {
          nextControl.setSelectionRange(selection[0], selection[1], selection[2]);
        } catch (_) {
        }
      }
    }
    window.scrollTo(scroll[0], scroll[1]);
  }, 240);
}
function rebuildGenericContentPage() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol") || document.querySelector(".contentCol");
  if (!columns || !source || columns.querySelector("#hltv-md3-generic-root")) return;
  // Keep HLTV's own fields, validation, and event listeners in place. Never
  // serialize account data into the generic renderer or mirror password inputs.
  const route = normalizeRoutePath(location.pathname);
  const panel = route === "/profile/settings" ? ".user-profile-settings" :
    /^\/profile\/\d+(?:\/|$)/.test(route) ? ".userprofile" :
    route === "/groups" ? ".friend-groups" :
    route === "/contact" ? ".contact" : null;
  const account = panel && source.querySelector(":scope > " + panel);
  if (account) {
    account.id = "hltv-md3-generic-root";
    account.classList.add("md3-account-page");
    account.dataset.hltvMd3Route = route;
    account.setAttribute("role", "main");
    columns.classList.add("md3-account-mounted");
    if (route === "/contact") prepareContactPage(account);
    return;
  }
  // HLTV includes hidden error templates above the live content on app pages.
  const heading = ["h1", ".forum-rules h2", ".standard-headline", ".headline"]
    .map((selector) => Array.from(source.querySelectorAll(selector)).find((node) =>
      !node.closest(".hidden,[hidden],[aria-hidden=true]") && node.textContent.trim()))
    .find(Boolean);
  const title = source.querySelector(".forum-search-form") ? "Forum search" :
    heading?.textContent.replace(/\s+/g, " ").trim() || document.title.replace(/\s*\|\s*HLTV\.org$/i, "").trim();
  const sideSources = Array.from(columns.children).filter((child) => child !== source && child.matches(".leftCol,.rightCol") && child.textContent.replace(/\s+/g, " ").trim().length > 12);
  if (!source.children.length && !sideSources.length) return;
  installGenericPageStyles();
  const root = createPageRoot("generic", "md3x-root", title || "HLTV page", normalizeRoutePath(location.pathname));
  const search = route === "/search" && source.querySelector(":scope > .search");
  if (search) {
    buildSiteSearch(search, root);
    columns.classList.add("md3x-mounted");
    columns.append(root);
    return;
  }
  const hero = createElement("header", "md3x-hero");
  hero.append(createElement("p", "md3x-kicker", normalizeRoutePath(location.pathname).split("/").filter(Boolean).slice(0, 2).join(" / ") || "HLTV"), createElement("h1", "md3x-title", title));
  const { layout, main } = createPageLayout("md3x");
  if (source.querySelector(".bc-article-not-available-hubs")) main.classList.add("md3x-regional");
  const rules = source.querySelector(".fantasy-rules");
  const mainContent = rules ? buildFantasyRules(rules) : buildGenericColumnContent(source, { title });
  if (mainContent) main.append(mainContent);
  const aside = createElement("aside", "md3x-aside");
  aside.setAttribute("aria-label", "Related information");
  sideSources.forEach((sideSource) => {
    const content = buildGenericColumnContent(sideSource, { className: "is-sidebar", aside: true });
    if (content) aside.append(content);
  });
  if (!main.childElementCount && !aside.childElementCount) return;
  if (aside.childElementCount) layout.insertBefore(aside, aside.querySelector(".md3-filter-panel,.md3-filter-group") ? main : null);
  root.append(hero, layout);
  columns.classList.add("md3x-mounted");
  columns.append(root);
  if (!genericRefreshBoundSources.has(source)) {
    const queueCurrentGenericRefresh = (event) => {
      // Search results only change on navigation. Replacing this form while
      // editing its mirrored controls interrupts typing and pending clicks.
      if (event.target.closest?.(".forum-search-form")) return;
      const currentRoute = normalizeRoutePath(location.pathname);
      const currentRoot = document.getElementById("hltv-md3-generic-root");
      if (currentRoot?.dataset.hltvMd3Route === currentRoute) queueGenericPageRefresh(currentRoute);
    };
    source.addEventListener("click", queueCurrentGenericRefresh, true);
    source.addEventListener("input", queueCurrentGenericRefresh, true);
    source.addEventListener("change", queueCurrentGenericRefresh, true);
    source.addEventListener("submit", queueCurrentGenericRefresh, true);
    genericRefreshBoundSources.add(source);
  }
}
export {
  queueGenericPageRefresh,
  rebuildGenericContentPage
};
