import { installStatsSort } from "./table-sort.js";

// Some HLTV links omit the active opponent threshold or reset the sort when
// changing one filter. Only carry compatible parameters within this table.
function keepTableOptions(source, page, params) {
  const selected = source.querySelector(".stats-min-maps-chip a.selected[href]");
  const minimum = selected ? new URL(selected.href).searchParams.get("minMapCount") : page.searchParams.get("minMapCount");
  const fast = source.classList.contains("stats-player-multi-kills") && page.searchParams.get("fast") === "true";
  const sort = params.get("sortColumn");
  const order = params.get("sortDirection");
  if (!minimum && !fast && !sort) return;
  const links = source.querySelectorAll('thead th > a[href],.pagination-component a[href],a.stats-filter-chip-option[href],.toggle-fast-multi-kills-only a[href],.stats-top-menu .tabs:not(.context-tabs) a[href]');
  for (const link of links) {
    const url = new URL(link.href);
    if (url.origin !== page.origin) continue;
    const samePage = url.pathname === page.pathname;
    const subTab = fast && link.closest(".stats-top-menu") && url.pathname.startsWith("/stats/players/multikills/");
    if (!samePage && !subTab) continue;
    const query = url.searchParams;
    if (minimum && !link.classList.contains("stats-min-maps-option") && !query.has("minMapCount")) query.set("minMapCount", minimum);
    if (fast && !link.closest(".toggle-fast-multi-kills-only") && !query.has("fast")) query.set("fast", "true");
    if (sort && order && samePage && !query.has("sortColumn")) {
      query.set("sortColumn", sort);
      query.set("sortDirection", order);
    }
    if (url.href !== link.href) link.setAttribute("href", url.pathname + url.search + url.hash);
  }
}

// History links describe the next order, not the one currently displayed.
// A replacement section can arrive before its new URL is committed.
function markHistorySort(source, links, href) {
  const pager = source.querySelector(".pagination-next[href],.pagination-prev[href]");
  const page = new URL(href);
  const params = pager ? new URL(pager.href).searchParams : page.searchParams;
  keepTableOptions(source, page, params);
  const column = params.get("sortColumn");
  const direction = params.get("sortDirection")?.toLowerCase();
  const defaultColumn = source.classList.contains("stats-player-opponents") ? "Rating" : "Date";
  for (const link of links) {
    const cell = link.parentElement;
    const key = new URL(link.href).searchParams.get("sortColumn");
    cell.classList.add("md3ts-sort");
    if (cell.classList.contains("smartphone-only")) continue;
    if (column && key === column && (direction === "ascending" || direction === "descending")) {
      cell.setAttribute("aria-sort", direction);
    } else if (!column && key === defaultColumn) {
      cell.setAttribute("aria-sort", "descending");
    }
  }
}

// Keep the all-time summary outside the sortable body, but in the same
// column layout and horizontal scroll region as the yearly values.
function attachCareerSummary(table) {
  const section = table.nextElementSibling;
  if (!section?.matches(".fullCareer")) return;
  const summary = section.querySelector("table.stats-table");
  if (summary?.rows.length !== 1 || summary.rows[0].cells.length !== table.tHead.rows[0].cells.length) return;
  const row = table.createTFoot().insertRow();
  for (const original of summary.rows[0].cells) {
    // The standalone summary was incorrectly initialized as a sortable header.
    const cell = row.insertCell();
    cell.append(...original.childNodes);
  }
  row.cells[0].setAttribute("role", "rowheader");
  section.remove();
}

// Career cells contain a rating followed by a map count. The site's numeric
// sorter combines those values and reports the reverse order to screen readers.
function installCareerSort(table) {
  attachCareerSummary(table);
  installStatsSort(table, true);
}

export function decoratePlayerTables(source, href) {
  const links = source.querySelectorAll('table.stats-table thead th > a[href*="sortColumn="]');
  if (links.length) markHistorySort(source, links, href);
  const career = source.querySelector("th.statsPlayerCareerPeriod")?.closest("table");
  if (career) installCareerSort(career);
}
