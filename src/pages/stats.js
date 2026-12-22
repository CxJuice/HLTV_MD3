import { createFilterPanel, createFilterField } from '../components/selection/filters.js';
import { createStatus } from "../components/communication/status.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { createElement } from "../components/foundation/element.js";
import { buildStatsEventContext } from "../components/hltv/forum-thread/stats-event-context.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText, sourceImage } from "../data/source.js";
import { buildStatsLeaderboard } from "../components/hltv/stats-leaderboards/stats-leaderboard.js";
import { buildStatsWeaponChart } from "../components/hltv/stats-leaderboards/stats-weapon-chart.js";
import { createCard } from "../components/containment/card.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { installStatsOverviewStyles, installStatsDataPageStyles } from "../components/hltv/stats/styles.js";
import { safeStatsPageHref } from "../components/hltv/stats/model.js";
import { createTable, createTableCell } from "../components/collections/table.js";
import { createPillAction } from "../components/actions/button.js";
import { appendDataImage } from "../components/media/image.js";
import { renderProfileChart } from "../components/hltv/profile/chart.js";
import { location } from "../core/navigation.js";
import { mountStatsIndex } from "./stats-player.js";
function rebuildStatsOverview() {
  const widthControl = document.querySelector(".bgPadding .widthControl");
  const source = widthControl?.querySelector(":scope > .colCon .contentCol .stats-section");
  const sourceLayout = widthControl?.querySelector(":scope > .colCon");
  if (!widthControl || !source || !sourceLayout || widthControl.querySelector("#hltv-md3-stats-root")) return;
  if (sourceLayout.querySelector("#stats-sidebar") || source.querySelector(":scope > .stats-filters .stats-filter-chip-toggle")) {
    mountStatsIndex();
    return;
  }
  const root = createElement("main", "md3-stats-root");
  root.id = "hltv-md3-stats-root";
  root.setAttribute("aria-label", "Counter-Strike statistics overview");
  const eventContext = buildStatsEventContext(source);
  if (eventContext) root.append(eventContext);
  const layout = createElement("div", "md3s-layout");
  const main = createElement("div", "md3s-main");
  const intro = createElement("section", "md3s-intro");
  const titleRow = createElement("div", "md3s-title-row");
  titleRow.append(createElement("h1", "md3s-title", "Counter-Strike statistics"));
  const navSource = document.querySelector(".leftCol .stats-section");
  const navLinks = Array.from(navSource?.querySelectorAll("a.sidebar-single-line-item[href]") || []);
  if (navLinks.length) {
    const nav = createElement("nav", "md3s-nav");
    nav.setAttribute("aria-label", "Statistics sections");
    navLinks.forEach((item) => {
      const link = dataAnchor(item.getAttribute("href"), "md3s-nav-link", item.textContent.replace(/\s+/g, " ").trim());
      if (item.classList.contains("selected")) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
      nav.append(link);
    });
    titleRow.append(nav);
  }
  intro.append(titleRow);
  const quickSource = source.querySelector(".stats-quick-navigation-container");
  const quickLinks = Array.from(quickSource?.querySelectorAll("a.stats-quick-navigation[href]") || []);
  if (quickLinks.length) {
    const quick = createElement("nav", "md3s-quick-nav");
    quick.setAttribute("aria-label", "Quick statistics");
    quickLinks.forEach((item) => quick.append(dataAnchor(item.getAttribute("href"), "md3s-quick-link", item.textContent.replace(/\s+/g, " ").trim())));
    intro.append(quick);
  }
  main.append(intro);
  const rankings = source.querySelector(".columns");
  if (rankings) {
    const grid = createElement("div", "md3s-leaderboards");
    Array.from(rankings.querySelectorAll(":scope > .col")).forEach((column) => {
      const title = sourceText(column, [":scope > .standard-headline"]) || "Top statistics";
      const section = buildStatsLeaderboard(column, title);
      if (section) grid.append(section);
    });
    if (grid.childElementCount) main.append(grid);
  }
  const weaponChart = buildStatsWeaponChart(source);
  if (weaponChart) main.append(weaponChart);
  const aside = createElement("aside", "md3s-aside");
  const filterCard = createFilterPanel({ tag: "section", className: "md3s-filter-card" });
  filterCard.append(createElement("h2", "md3s-filter-title", "Statistics filters"));
  const topMenu = source.querySelector(".stats-top-menu");
  const filterGrid = createElement("div", "md3s-filter-grid");
  Array.from(topMenu?.querySelectorAll(".stats-sub-navigation-title") || []).forEach((groupSource) => {
    const label = sourceText(groupSource, [".tab-title"]) || "Filter";
    const sourceSelect = groupSource.querySelector("select");
    if (sourceSelect) {
      const field = createFilterField({ className: "md3s-filter-field" });
      field.append(createElement("span", "md3s-filter-label", label));
      const control = createNativeControl({ tag: "select", className: "md3s-select", label: void 0 });
      Array.from(sourceSelect.options).forEach((option) => {
        const copy = createNativeControl({ tag: "option", className: "", label: void 0 });
        copy.value = option.value;
        copy.textContent = option.textContent;
        control.append(copy);
      });
      control.value = sourceSelect.value;
      control.addEventListener("change", () => {
        sourceSelect.value = control.value;
        sourceSelect.dispatchEvent(new Event("change", { bubbles: true }));
      });
      field.append(control);
      filterGrid.append(field);
      return;
    }
    const mapSource = groupSource.querySelector(".stats-sub-navigation-simple-filter-map");
    const mapLinks = Array.from(topMenu?.querySelectorAll("a[href]") || []).filter((item) => item.getAttribute("href")?.startsWith("/stats") && !item.classList.contains("stats-quick-navigation"));
    if (mapLinks.length) {
      const group = document.createElement("details");
      group.className = "md3s-map-filter";
      const summary = document.createElement("summary");
      summary.textContent = label + " · " + (mapLinks.find((item) => item.classList.contains("active"))?.textContent.trim() || "All");
      group.append(summary);
      const options = createElement("div", "md3s-map-options");
      mapLinks.forEach((item) => {
        const link = dataAnchor(item.getAttribute("href"), "md3s-map-link", item.textContent.trim());
        if (item.classList.contains("active")) link.classList.add("is-active");
        options.append(link);
      });
      group.append(options);
      filterGrid.append(group);
    }
  });
  filterCard.append(filterGrid);
  aside.append(filterCard);
  layout.append(aside, main);
  root.append(layout);
  widthControl.classList.add("md3-stats-mounted");
  widthControl.append(root);
  installStatsOverviewStyles();
}
function rebuildStatsDataPage() {
  const widthControl = document.querySelector(".bgPadding .widthControl");
  const sourceLayout = widthControl?.querySelector(":scope > .colCon");
  const source = sourceLayout?.querySelector(".contentCol .stats-section");
  if (!widthControl || !sourceLayout || !source || widthControl.querySelector("#hltv-md3-stats-listing-root")) return;
  if (sourceLayout.querySelector("#stats-sidebar") || source.matches(".stats-event-aces, .stats-event-clutches") ||
      source.querySelector(":scope > .stats-filters .stats-filter-chip-toggle")) {
    mountStatsIndex();
    return;
  }
  const root = createElement("main", "md3sl-root");
  root.id = "hltv-md3-stats-listing-root";
  root.setAttribute("aria-label", "Counter-Strike statistics data");
  const layout = createElement("div", "md3sl-layout");
  const main = createElement("div", "md3sl-main");
  const intro = createCard({ tag: "section", className: "md3sl-card md3sl-intro", label: void 0 });
  const title = sourceText(source, ["h1", ".standard-headline"]) || "Statistics";
  intro.append(createElement("h1", "md3sl-title", title));
  const navSource = document.querySelector(".leftCol .stats-section");
  const navLinks = Array.from(navSource?.querySelectorAll("a.sidebar-single-line-item[href]") || []);
  if (navLinks.length) {
    const nav = createElement("nav", "md3sl-nav");
    nav.setAttribute("aria-label", "Statistics sections");
    navLinks.forEach((item) => {
      const href = safeStatsPageHref(item.getAttribute("href"));
      if (!href) return;
      const link = dataAnchor(href, "md3sl-nav-link", item.textContent.replace(/\s+/g, " ").trim());
      if (item.classList.contains("selected")) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
      nav.append(link);
    });
    intro.append(nav);
  }
  main.append(intro);
  const sourceTable = source.querySelector("table.stats-table");
  if (sourceTable) {
    let renderRows = function() {
      const query = search.value.trim().toLocaleLowerCase();
      let rows = sourceRows.filter((item) => !query || item.searchText.includes(query));
      if (sortState.column >= 0) {
        const index = sortState.column;
        rows = rows.slice().sort((a, b) => {
          const first = String(a.sortValues[index] ?? "").trim();
          const second = String(b.sortValues[index] ?? "").trim();
          const firstNumber = Number(first.replace(/[,+\s]/g, ""));
          const secondNumber = Number(second.replace(/[,+\s]/g, ""));
          const bothNumeric = first !== "" && second !== "" && Number.isFinite(firstNumber) && Number.isFinite(secondNumber);
          const comparison = bothNumeric ? firstNumber - secondNumber : first.localeCompare(second, void 0, { numeric: true, sensitivity: "base" });
          return comparison * sortState.direction || a.originalIndex - b.originalIndex;
        });
      }
      body.replaceChildren(...rows.slice(0, visibleLimit).map(makeRow));
      status.textContent = rows.length ? `Showing ${Math.min(visibleLimit, rows.length)} of ${rows.length} rows` : "No matching rows";
      more.hidden = rows.length <= visibleLimit;
    };
    const dataCard = createCard({ tag: "section", className: "md3sl-card md3sl-data-card", label: void 0 });
    const toolbar = createElement("div", "md3sl-toolbar");
    const searchLabel = createElement("label", "md3sl-search-label", "Search this table");
    const search = createNativeControl({ tag: "input", className: "md3sl-search", label: void 0 });
    search.type = "search";
    search.placeholder = "Search loaded results";
    search.setAttribute("aria-label", "Search loaded statistics");
    searchLabel.append(search);
    toolbar.append(searchLabel);
    const tableWrap = createElement("div", "md3sl-table-wrap");
    const table = createTable({ className: "" });
    table.className = "md3sl-table";
    const head = document.createElement("thead");
    const headRow = document.createElement("tr");
    const sourceHeaders = Array.from(sourceTable.querySelectorAll("thead th"));
    let sortState = { column: -1, direction: 1 };
    const columns = sourceHeaders.map((sourceHeader, columnIndex) => {
      const cell = createTableCell({ tag: "th", className: "", label: void 0 });
      cell.scope = "col";
      const sort = createNativeButton({ className: "md3sl-sort", label: sourceHeader.textContent.replace(/\s+/g, " ").trim() });
      sort.type = "button";
      sort.addEventListener("click", () => {
        sortState = {
          column: columnIndex,
          direction: sortState.column === columnIndex ? -sortState.direction : 1
        };
        renderRows();
        headRow.querySelectorAll("th").forEach((th) => th.removeAttribute("aria-sort"));
        cell.setAttribute("aria-sort", sortState.direction > 0 ? "ascending" : "descending");
      });
      cell.append(sort);
      headRow.append(cell);
      return sourceHeader.textContent.replace(/\s+/g, " ").trim();
    });
    head.append(headRow);
    table.append(head);
    const body = document.createElement("tbody");
    table.append(body);
    tableWrap.append(table);
    dataCard.append(toolbar, tableWrap);
    const sourceRows = Array.from(sourceTable.querySelectorAll("tbody tr")).slice(0, 200).map((row, originalIndex) => {
      const cells = Array.from(row.cells).map((sourceCell) => {
        const links = Array.from(sourceCell.querySelectorAll("a[href]")).filter((link) => !link.classList.contains("context-button"));
        const images = Array.from(sourceCell.querySelectorAll("img"));
        const linkedImages = new Map(links.map((link) => [link, []]));
        const standaloneImages = [];
        images.forEach((image) => {
          const owner = links.find((link) => link.contains(image));
          if (owner) linkedImages.get(owner).push(image);
          else standaloneImages.push(image);
        });
        const sortImage = images.find((image) => !image.classList.contains("day-only") && !image.classList.contains("night-only"));
        const sortValue = sourceCell.getAttribute("data-sort") || sourceCell.textContent.replace(/\s+/g, " ").trim() || sortImage?.alt || "";
        return { sourceCell, links, standaloneImages, linkedImages, sortValue };
      });
      return {
        row,
        cells,
        originalIndex,
        searchText: row.textContent.replace(/\s+/g, " ").trim().toLocaleLowerCase(),
        sortValues: cells.map(({ sortValue }) => sortValue)
      };
    });
    let visibleLimit = 40;
    const status = createStatus({tag:"p",className:"md3sl-status",label:undefined,kind:"status"});
    const more = createPillAction({ label: "Show more rows", className: "md3sl-more", primary: false, compact: false });
    more.type = "button";
    more.addEventListener("click", () => {
      visibleLimit += 40;
      renderRows();
    });
    dataCard.append(status, more);
    const visibleSourceImages = (images, darkTheme) => images.filter((image) => {
      if (image.closest('[hidden],.hidden,[aria-hidden="true"]')) return false;
      if (image.classList.contains("day-only") && darkTheme) return false;
      if (image.classList.contains("night-only") && !darkTheme) return false;
      return true;
    });
    const appendSourceImage = (target, sourceImageNode, kind = "icon") => {
      const imageData = sourceImage(sourceImageNode, null, kind === "flag" ? 24 : 36);
      if (!imageData) return;
      const image = appendDataImage(target, imageData, "md3sl-" + kind, kind === "flag" ? "" : imageData.alt);
      if (image && kind === "flag") image.setAttribute("aria-hidden", "true");
    };
    const makeRow = (sourceRowData) => {
      const row = document.createElement("tr");
      const darkTheme = document.documentElement.dataset.hltvMd3Theme === "dark";
      sourceRowData.cells.forEach(({ sourceCell, links, standaloneImages, linkedImages }, columnIndex) => {
        const cell = createTableCell({ tag: "td", className: "", label: void 0 });
        const sourceLinks = links.filter((link) => !link.closest('[hidden],.hidden,[aria-hidden="true"]'));
        const standalone = visibleSourceImages(standaloneImages, darkTheme);
        standalone.slice(0, 2).forEach((image) => appendSourceImage(cell, image, image.classList.contains("flag") ? "flag" : "icon"));
        if (sourceLinks.length) {
          const entityList = createElement("div", "md3sl-entities");
          sourceLinks.slice(0, 4).forEach((sourceLink) => {
            const href = safeStatsPageHref(sourceLink.getAttribute("href"));
            const linkedVisibleImages = visibleSourceImages(linkedImages.get(sourceLink) || [], darkTheme).slice(0, 1);
            const label = sourceLink.textContent.replace(/\s+/g, " ").trim() || linkedVisibleImages[0]?.alt || sourceCell.getAttribute("data-sort") || "";
            if (!href && !label && !linkedVisibleImages.length) return;
            const link = dataAnchor(href, "md3sl-entity", "");
            linkedVisibleImages.forEach((image) => appendSourceImage(link, image, image.classList.contains("flag") ? "flag" : "icon"));
            if (label) link.append(createElement("span", "md3sl-entity-name", label));
            entityList.append(link);
          });
          if (entityList.childElementCount) cell.append(entityList);
        } else if (!standalone.length) {
          const value = sourceCell.textContent.replace(/\s+/g, " ").trim();
          if (value) cell.textContent = value;
        }
        if (columnIndex === 0) cell.classList.add("md3sl-primary-cell");
        else if (/rating|k\/d|diff|round|maps|\bw\b/i.test(columns[columnIndex] || "")) cell.classList.add("md3sl-number-cell");
        row.append(cell);
      });
      return row;
    };
    search.addEventListener("input", () => {
      visibleLimit = 40;
      renderRows();
    });
    renderRows();
    main.append(dataCard);
  } else {
    const mapNavigation = source.querySelector(".maps-navigation");
    const mapLinks = Array.from(mapNavigation?.querySelectorAll("a[href]") || []);
    if (mapLinks.length) {
      const mapCard = createCard({ tag: "section", className: "md3sl-card md3sl-map-card", label: void 0 });
      mapCard.append(createElement("h2", "md3sl-card-title", "Maps"));
      const mapGrid = createElement("nav", "md3sl-map-grid");
      mapGrid.setAttribute("aria-label", "Maps");
      mapLinks.forEach((item) => {
        const href = safeStatsPageHref(item.getAttribute("href"));
        if (href) mapGrid.append(dataAnchor(href, "md3sl-map-link", item.textContent.replace(/\s+/g, " ").trim()));
      });
      mapCard.append(mapGrid);
      main.append(mapCard);
    }
    const chartHosts = Array.from(new Set(Array.from(source.querySelectorAll("[data-chartjs-config] canvas")).map((canvas) => canvas.closest("[data-chartjs-config]")).filter(Boolean)));
    chartHosts.forEach((host) => {
      const canvas = host.querySelector("canvas");
      const heading = sourceText(host, [".standard-headline", "h2", "h3"]) || "Statistics chart";
      const chart = canvas ? renderProfileChart(canvas) : null;
      if (!chart) return;
      const card = createCard({ tag: "section", className: "md3sl-card md3sl-chart-card", label: void 0 });
      card.append(createElement("h2", "md3sl-card-title", heading), chart);
      main.append(card);
    });
  }
  const aside = createElement("aside", "md3sl-aside");
  const filters = Array.from(source.querySelectorAll(".stats-top-menu .stats-sub-navigation-title"));
  if (filters.length) {
    const filterCard = createFilterPanel({ tag: "section", className: "md3sl-card md3sl-filters" });
    filterCard.append(createElement("h2", "md3sl-card-title", "Statistics filters"));
    filters.forEach((groupSource) => {
      const label = sourceText(groupSource, [".tab-title"]) || "Filter";
      const selectSource = groupSource.querySelector("select");
      if (selectSource) {
        const field = createFilterField({ className: "md3sl-filter-field" });
        field.append(createElement("span", "md3sl-filter-label", label));
        const control = createNativeControl({ tag: "select", className: "md3sl-select", label: void 0 });
        const destinations = [];
        Array.from(selectSource.options).forEach((option, index) => {
          const copy = createNativeControl({ tag: "option", className: "", label: void 0 });
          copy.value = String(index);
          copy.textContent = option.textContent.replace(/\s+/g, " ").trim();
          copy.selected = option.selected;
          copy.disabled = option.disabled;
          destinations.push(option.getAttribute("data-link") || "");
          control.append(copy);
        });
        control.setAttribute("aria-label", label);
        control.addEventListener("change", () => {
          const href = safeStatsPageHref(destinations[Number(control.value)] || "");
          if (href) location.assign(href);
        });
        field.append(control);
        filterCard.append(field);
        return;
      }
      const mapOptions = groupSource.nextElementSibling?.matches(".stats-sub-navigation-simple-filter-map-hover") ? groupSource.nextElementSibling : null;
      const links = Array.from(groupSource.querySelectorAll("a[href]")).concat(Array.from(mapOptions?.querySelectorAll("a[href]") || []));
      if (!links.length) return;
      const group = document.createElement("details");
      group.className = "md3sl-filter-group";
      group.append(createElement("summary", "", label));
      const options = createElement("div", "md3sl-filter-options");
      links.forEach((item) => {
        const href = safeStatsPageHref(item.getAttribute("href"));
        if (!href) return;
        const chip = dataAnchor(href, "md3sl-filter-chip", item.textContent.trim());
        if (item.classList.contains("active")) {
          chip.classList.add("is-active");
          chip.setAttribute("aria-current", "page");
        }
        options.append(chip);
      });
      if (options.childElementCount) group.append(options);
      filterCard.append(group);
    });
    aside.append(filterCard);
  }
  if (aside.childElementCount) layout.append(aside);
  layout.append(main);
  root.append(layout);
  widthControl.classList.add("md3-stats-listing-mounted");
  widthControl.append(root);
  installStatsDataPageStyles();
}
export {
  rebuildStatsDataPage,
  rebuildStatsOverview
};
