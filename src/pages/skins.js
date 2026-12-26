import { createFilterLayout } from "../components/selection/filters.js";
import { normalizeRoutePath } from "../core/routes.js";
import { commitStartupPageRender } from "../core/startup.js";
import { location } from "../core/navigation.js";
import { pageClearTimeout, pageTimeout, PageMutationObserver } from "../core/resources.js";
import { skinsState } from "../components/hltv/skins/state.js";
import { restoreSkinsChart } from "../components/hltv/skins/restore-skins-chart.js";
import { installGenericPageStyles } from "../components/hltv/generic/styles.js";
import { installSkinsPageStyles } from "../components/hltv/skins/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { buildSkinDirectory } from "../components/hltv/skins/catalog.js";
import { skinsRefreshBoundSources, skinsSourceObservers } from "../core/page-state.js";
import { appendSkinLanding, appendFeaturedSkins } from "../components/hltv/skins/landing.js";
import { appendSkinListingHeader, buildSkinFilters, appendSkinListing } from "../components/hltv/skins/listing.js";
import { appendSkinProductHeader, appendSkinProduct } from "../components/hltv/skins/product.js";
import { marketSignature } from "../components/hltv/skins/skin-market-offers.js";

function queueSkinsPageRefresh(route = normalizeRoutePath(location.pathname)) {
  pageClearTimeout(skinsState.skinsPageRefreshTimer);
  skinsState.skinsPageRefreshTimer = pageTimeout(() => {
    skinsState.skinsPageRefreshTimer = 0;
    if (normalizeRoutePath(location.pathname) !== route) return;
    const previousRoot = document.getElementById("hltv-md3-skins-root");
    if (!previousRoot || previousRoot.dataset.hltvMd3Route !== route) return;
    const columns = previousRoot.closest(".colCon");
    const filtersOpen = previousRoot.querySelector(".md3s-advanced-filters")?.open;
    restoreSkinsChart(previousRoot);
    const focusable = Array.from(previousRoot.querySelectorAll("input,textarea,select,button"));
    const activeIndex = focusable.indexOf(document.activeElement);
    const activeControl = activeIndex >= 0 ? focusable[activeIndex] : null;
    const selection = activeControl && "selectionStart" in activeControl ? [activeControl.selectionStart, activeControl.selectionEnd, activeControl.selectionDirection] : null;
    const scroll = [window.scrollX, window.scrollY];
    previousRoot.remove();
    columns?.classList.remove("md3skins-mounted");
    rebuildSkinsPage();
    commitStartupPageRender();
    const nextRoot = document.getElementById("hltv-md3-skins-root");
    if (filtersOpen) nextRoot?.querySelector(".md3s-advanced-filters")?.setAttribute("open", "");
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
  }, 260);
}

function rebuildSkinsPage() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .skins");
  if (!columns || !source || document.getElementById("hltv-md3-skins-root")) return;
  installGenericPageStyles();
  installSkinsPageStyles();
  const route = normalizeRoutePath(location.pathname);
  const isLanding = route === "/skins";
  const root = createElement("main", "md3s-root");
  root.id = "hltv-md3-skins-root";
  root.dataset.hltvMd3Route = route;
  const title = sourceText(source, [".header-filters-title", ".header-filters-wrapper h1", ".skins-splash-header h1"]);
  const productHeader = source.querySelector(".skin-header");
  const pageTitle = sourceText(productHeader, ["h1"]) || title || document.title.replace(/\s*[—|].*HLTV\.org$/i, "").trim() || "CS2 skins";
  root.setAttribute("aria-label", isLanding ? title || "CS2 skins" : pageTitle);

  const splash = isLanding && source.querySelector(".skins-splash-header");
  let catalogFilters;
  if (splash) {
    appendSkinLanding(root, source, splash, pageTitle);
  } else if (productHeader) {
    appendSkinProductHeader(root, source, pageTitle, productHeader);
  } else {
    appendSkinListingHeader(root, source, route, pageTitle);
    const filters = source.querySelector(".header-filters-wrapper, .skin-collection-header");
    if (filters) catalogFilters = buildSkinFilters(filters);
  }

  const directory = buildSkinDirectory(source);
  if (directory) root.querySelector(".md3s-hero")?.after(directory);
  const main = source.querySelector(".skins-main, .skin-main");
  const catalog = catalogFilters ? createElement("div", "md3s-catalog") : root;
  if (catalogFilters) root.append(createFilterLayout(catalog, catalogFilters));
  if (main) {
    const pageSections = Array.from(main.querySelectorAll(":scope > section"));
    if (productHeader) appendSkinProduct(root, source, pageSections);
    else if (isLanding && pageSections.length) appendFeaturedSkins(root, pageSections);
    else appendSkinListing(catalog, main, isLanding);
  }
  if (!root.querySelector(".md3s-section,.md3s-category-grid")) return;
  columns.classList.add("md3skins-mounted");
  columns.append(root);
  bindSkinUpdates(source, route, productHeader);
}

function bindSkinUpdates(source, route, productHeader) {
  if (!skinsRefreshBoundSources.has(source)) {
    const queueRefresh = (event) => {
      if (event.type === "input" && event.target?.closest?.(".skins-splash-header")) return;
      queueSkinsPageRefresh(route);
    };
    ["click", "input", "change", "submit"].forEach((type) => source.addEventListener(type, queueRefresh, true));
    skinsRefreshBoundSources.add(source);
  }
  if (productHeader && !skinsSourceObservers.has(source)) {
    const observedSource = source.querySelector(".skin-body") || source;
    const syncMarket = () => {
      if (normalizeRoutePath(location.pathname) !== route) return;
      const currentOffers = source.querySelector(".skin-sidebar .skin-partners:not(.hidden)");
      if (!currentOffers?.querySelector("a[href]")) return;
      const signature = marketSignature(currentOffers);
      const renderedSignature = document.querySelector("#hltv-md3-skins-root .md3s-market-section")?.dataset.sourceSignature || "";
      if (signature && signature !== renderedSignature) queueSkinsPageRefresh(route);
    };
    const observer = new PageMutationObserver(syncMarket);
    observer.observe(observedSource, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] });
    skinsSourceObservers.set(source, observer);
    syncMarket();
  }
}
export {
  queueSkinsPageRefresh,
  rebuildSkinsPage
};
