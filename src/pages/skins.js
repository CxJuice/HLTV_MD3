import { createFilterLayout, createFilterPanel, adoptFilterPanel } from '../components/selection/filters.js';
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
import { renderProfileDataNode } from "../components/hltv/profile/data-node.js";
import { buildSkinCategoryCard } from "../components/hltv/skins/skin-category-card.js";
import { buildSkinDirectory, buildSkinPlayers } from "../components/hltv/skins/catalog.js";
import { buildSkinReleaseCard } from "../components/hltv/skins/skin-release-card.js";
import { buildSkinItemCard } from "../components/hltv/skins/skin-item-card.js";
import { buildSkinDetailHero } from "../components/hltv/skins/skin-detail-hero.js";
import { buildSkinConditionTable } from "../components/hltv/skins/skin-condition-table.js";
import { buildSkinMarketOffers } from "../components/hltv/skins/skin-market-offers.js";
import { buildSkinPriceHistoryContent } from "../components/hltv/skins/skin-price-history-content.js";
import { skinsChartOrigins, skinsRefreshBoundSources, skinsSourceObservers } from "../core/page-state.js";
import { createActionLink } from "../components/actions/button.js";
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
  root.setAttribute("aria-label", sourceText(source, [".header-filters-title", ".header-filters-wrapper h1", ".skins-splash-header h1"]) || "CS2 skins");
  const splash = source.querySelector(".skins-splash-header");
  let catalogFilters;
  const filterHeader = source.querySelector(".header-filters-wrapper, .skin-collection-header");
  const productHeader = source.querySelector(".skin-header");
  const pageTitle = sourceText(productHeader, ["h1"]) || sourceText(source, [".header-filters-title", ".header-filters-wrapper h1", ".skins-splash-header h1"]) || document.title.replace(/\s*[—|].*HLTV\.org$/i, "").trim() || "CS2 skins";
  if (!isLanding) root.setAttribute("aria-label", pageTitle);
  if (isLanding && splash) {
    const hero = createElement("header", "md3s-hero");
    hero.append(createElement("p", "md3s-kicker", "SKINS"), createElement("h1", "md3s-title", sourceText(splash, ["h1"]) || pageTitle));
    const description = sourceText(splash, [".header-description", "p"]);
    if (description) hero.append(createElement("p", "md3s-description", description));
    const search = splash.querySelector(".search-wrap");
    const searchContent = search ? renderProfileDataNode(search, { remaining: 48, images: 2 }) : null;
    if (searchContent) hero.append(searchContent);
    root.append(hero);
    const categorySources = Array.from(source.querySelectorAll(":scope > .quick-links-grid > a.quick-link[href]"));
    const categoryGrid = createElement("div", "md3s-category-grid");
    categorySources.forEach((item) => {
      const card = buildSkinCategoryCard(item);
      if (card) categoryGrid.append(card);
    });
    if (categoryGrid.childElementCount) {
      const categories = createElement("section", "md3s-section md3s-category-section");
      categories.append(createElement("h2", "md3s-section-title", "Browse by category"), categoryGrid);
      root.append(categories);
    }
    const players = buildSkinPlayers(source.querySelector(".skin-players"));
    if (players) root.append(players);
    const releaseSource = source.querySelector(":scope > .newest-releases");
    if (releaseSource) {
      const releases = createElement("section", "md3s-section");
      const releaseTitle = sourceText(releaseSource, ["h2"]) || "Newest crates and collections";
      releases.append(createElement("h2", "md3s-section-title", releaseTitle));
      const grid = createElement("div", "md3s-release-grid");
      Array.from(releaseSource.querySelectorAll(".newest-release[href]")).slice(0, 4).forEach((item) => {
        const card = buildSkinReleaseCard(item);
        if (card) grid.append(card);
      });
      if (grid.childElementCount) releases.append(grid);
      if (releases.childElementCount > 1) root.append(releases);
    }
    const moversSource = source.querySelector(".popular-items-slider-section, .popular-items-slider");
    if (moversSource) {
      const movers = createElement("section", "md3s-section");
      movers.append(createElement("h2", "md3s-section-title", sourceText(moversSource, [".carousel-slider-header-wrapper", "h2"]) || "Price moves this week"));
      const grid = createElement("div", "md3s-item-grid md3s-movers-grid");
      Array.from(moversSource.querySelectorAll(".popular-items-slider-slider > .popular-item[href], .carousel-slider-elements > .popular-item[href]")).forEach((item) => {
        const card = buildSkinItemCard(item, { includeChange: true });
        if (card) grid.append(card);
      });
      if (grid.childElementCount) {
        movers.append(grid);
        root.append(movers);
      }
    }
  } else {
    const productDetail = Boolean(source.querySelector(".skin-header"));
    if (productDetail) {
      const hero = buildSkinDetailHero(source, pageTitle);
      if (hero) root.append(hero);
      const conditionTable = buildSkinConditionTable(source.querySelector(".skin-header"));
      if (conditionTable) {
        const prices = createElement("section", "md3s-section md3s-condition-section");
        prices.append(createElement("h2", "md3s-section-title", "Wear & variant prices"), conditionTable);
        root.append(prices);
      }
    } else {
      const hero = createElement("header", "md3s-hero md3s-compact-hero");
      hero.append(createElement("p", "md3s-kicker", route.split("/").filter(Boolean).slice(0, 2).join(" / ").toUpperCase() || "SKINS"), createElement("h1", "md3s-title", pageTitle));
      const release = sourceText(source, [".skin-collection-header .drops-date"]);
      if (release) hero.append(createElement("p", "md3s-kicker", release));
      root.append(hero);
      const breadcrumbs = source.querySelector(".breadcrumbs");
      const breadcrumbContent = breadcrumbs ? renderProfileDataNode(breadcrumbs, { remaining: 24, images: 0 }) : null;
      if (breadcrumbContent) {
        const nav = createElement("nav", "md3s-breadcrumbs");
        nav.setAttribute("aria-label", "Breadcrumb");
        nav.append(breadcrumbContent);
        root.append(nav);
      }
    }
    if (filterHeader && !productDetail) {
      const controls = createFilterPanel({ tag: "section", className: "md3s-section md3s-filter-section" });
      controls.append(createElement("h2", "md3s-section-title", "Browse and filter"));
      const row = createElement("div", "md3s-filter-row");
      [".currency-wrapper", ".sort-by-wrapper"].forEach((selector) => {
        const control = filterHeader.querySelector(selector);
        const rendered = control ? renderProfileDataNode(control, { remaining: 80, images: 2 }) : null;
        if (rendered) row.append(rendered);
      });
      if (row.childElementCount) controls.append(row);
      const popup = filterHeader.querySelector(".skins-filters-wrapper");
      const popupContent = popup?.querySelector(".popup-component-content");
      if (popup && popupContent) {
        const wasHidden = popup.classList.contains("hidden");
        if (wasHidden) popup.classList.remove("hidden");
        const advanced = createElement("details", "md3s-advanced-filters");
        advanced.append(createElement("summary", "", "More filters"));
        const content = createElement("div", "md3s-advanced-filter-content");
        const budget = { remaining: 420, images: 12 };
        Array.from(popupContent.children).forEach((child) => {
          if (child.matches(".popup-close-button,.popup-component-background")) return;
          const rendered = renderProfileDataNode(child, budget);
          if (rendered) content.append(rendered);
        });
        if (wasHidden) popup.classList.add("hidden");
        if (content.childElementCount) {
          advanced.append(content);
          controls.append(advanced);
        }
      }
      if (controls.childElementCount > 1) catalogFilters = adoptFilterPanel(controls);
    }
  }
  const directory = buildSkinDirectory(source);
  if (directory) root.querySelector(".md3s-hero")?.after(directory);
  const main = source.querySelector(".skins-main, .skin-main");
  const catalog = catalogFilters ? createElement("div", "md3s-catalog") : root;
  if (catalogFilters) root.append(createFilterLayout(catalog, catalogFilters));
  if (main) {
    const pageSections = Array.from(main.querySelectorAll(":scope > section"));
    const productDetail = Boolean(source.querySelector(".skin-header"));
    if (productDetail) {
      const partnersSource = source.querySelector(".skin-sidebar .skin-partners-container");
      const visiblePartners = partnersSource?.querySelector(".skin-partners:not(.hidden)");
      const priceSection = pageSections[0];
      const marketChart = createElement("div", "md3s-market-chart-layout");
      if (partnersSource && visiblePartners) {
        const market = createElement("section", "md3s-section md3s-market-section");
        market.append(createElement("h2", "md3s-section-title", sourceText(partnersSource, ["h2"]) || "Price & market availability"));
        const signature = Array.from(visiblePartners.querySelectorAll("a[href]")).map((link) => link.getAttribute("href") + ":" + link.textContent.replace(/\s+/g, " ").trim()).join("|");
        market.dataset.sourceSignature = signature;
        const offers = buildSkinMarketOffers(visiblePartners);
        if (offers) {
          market.append(offers);
        }
        marketChart.append(market);
      }
      if (priceSection) {
        const history = createElement("section", "md3s-section md3s-price-history-section");
        const renderedHistory = buildSkinPriceHistoryContent(priceSection);
        if (renderedHistory) {
          history.append(renderedHistory.content);
          if (renderedHistory.chartMove) skinsChartOrigins.set(root, renderedHistory.chartMove);
        }
        if (history.childElementCount) marketChart.append(history);
      }
      if (marketChart.childElementCount) root.append(marketChart);
      pageSections.slice(1).forEach((sourceSection) => {
        const players = buildSkinPlayers(sourceSection.querySelector(".skin-pros-wrapper"));
        if (players) {
          root.append(players);
          return;
        }
        const heading = sourceText(sourceSection, ["h2", "h3"]) || "Skin details";
        const productCards = Array.from(sourceSection.querySelectorAll(".popular-item[href]")).slice(0, 48);
        if (productCards.length) {
          const section2 = createElement("section", "md3s-section md3s-related-section");
          section2.append(createElement("h2", "md3s-section-title", heading));
          const grid = createElement("div", "md3s-item-grid");
          productCards.forEach((item) => {
            const card = buildSkinItemCard(item);
            if (card) grid.append(card);
          });
          if (grid.childElementCount) {
            section2.append(grid);
            root.append(section2);
          }
          return;
        }
        const semantic = /pros playing/i.test(heading) ? " md3s-pros-section" : /where to find/i.test(heading) ? " md3s-source-section" : /frequently asked/i.test(heading) ? " md3s-faq-section" : /about/i.test(heading) ? " md3s-about-section" : " md3s-detail-section";
        const section = createElement("section", "md3s-section md3s-rebuilt-source-section" + semantic);
        const rendered = renderProfileDataNode(sourceSection, { remaining: 1800, images: 72, backgroundChecks: 128 });
        if (rendered) {
          section.append(rendered);
          root.append(section);
        }
      });
    } else if (isLanding && pageSections.length) {
      pageSections.forEach((sourceSection) => {
        const heading = sourceText(sourceSection, ["h2", "h3"]) || "Featured skins";
        const headingLink = sourceSection.querySelector("h2 a[href],h3 a[href]");
        const section = createElement("section", "md3s-section");
        const sectionHeader = createElement("header", "md3s-section-header");
        sectionHeader.append(createElement("h2", "md3s-section-title", heading));
        if (headingLink) sectionHeader.append(createActionLink(headingLink.getAttribute("href"), "md3s-section-action", headingLink.textContent.trim() || "View all", { primary: false, compact: true }));
        section.append(sectionHeader);
        const grid = createElement("div", "md3s-item-grid");
        Array.from(sourceSection.querySelectorAll(".popular-item[href]")).forEach((item) => {
          const card = buildSkinItemCard(item);
          if (card) grid.append(card);
        });
        if (grid.childElementCount) {
          section.append(grid);
          root.append(section);
        }
      });
    } else {
      const products = Array.from(main.querySelectorAll(".skins-grid > .popular-item[href], .skins-grid .popular-item[href]"));
      if (products.length) {
        const section = createElement("section", "md3s-section md3s-products-section");
        section.append(createElement("h2", "md3s-section-title", isLanding ? "Featured skins" : "Skins"));
        const grid = createElement("div", "md3s-item-grid");
        products.slice(0, 60).forEach((item) => {
          const card = buildSkinItemCard(item);
          if (card) grid.append(card);
        });
        if (grid.childElementCount) section.append(grid);
        const pagination = main.querySelector(".pagination");
        const renderedPagination = pagination ? renderProfileDataNode(pagination, { remaining: 60, images: 0 }) : null;
        if (renderedPagination) {
          const nav = createElement("nav", "md3s-pagination");
          nav.setAttribute("aria-label", "Skin result pages");
          nav.append(renderedPagination);
          section.append(nav);
        }
        catalog.append(section);
      } else {
        Array.from(main.children).forEach((child) => {
          const rendered = renderProfileDataNode(child, { remaining: 360, images: 32 });
          if (!rendered || !rendered.textContent.trim() && !rendered.querySelector("img,a,button,table")) return;
          const section = createElement("section", "md3s-section md3s-detail-section");
          const title = sourceText(child, ["h2", "h3", "h4"]);
          if (title) section.append(createElement("h2", "md3s-section-title", title));
          section.append(rendered);
          catalog.append(section);
        });
      }
    }
  }
  if (!root.querySelector(".md3s-section,.md3s-category-grid")) return;
  columns.classList.add("md3skins-mounted");
  columns.append(root);
  if (!skinsRefreshBoundSources.has(source)) {
    const routeForRefresh = route;
    const queueRefresh = (event) => {
      if (event.type === "input" && event.target?.closest?.(".skins-splash-header")) return;
      queueSkinsPageRefresh(routeForRefresh);
    };
    ["click", "input", "change", "submit"].forEach((type) => source.addEventListener(type, queueRefresh, true));
    skinsRefreshBoundSources.add(source);
  }
  if (source.querySelector(".skin-header") && !skinsSourceObservers.has(source)) {
    const routeForRefresh = route;
    const observedSource = source.querySelector(".skin-body") || source;
    const syncMarket = () => {
      if (normalizeRoutePath(location.pathname) !== routeForRefresh) return;
      const currentOffers = source.querySelector(".skin-sidebar .skin-partners:not(.hidden)");
      if (!currentOffers?.querySelector("a[href]")) return;
      const signature = Array.from(currentOffers.querySelectorAll("a[href]")).map((link) => link.getAttribute("href") + ":" + link.textContent.replace(/\s+/g, " ").trim()).join("|");
      const renderedSignature = document.querySelector("#hltv-md3-skins-root .md3s-market-section")?.dataset.sourceSignature || "";
      if (signature && signature !== renderedSignature) queueSkinsPageRefresh(routeForRefresh);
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
