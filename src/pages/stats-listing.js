import { createElement } from "../components/foundation/element.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { installUserscriptStyle } from "../core/styles.js";
import { safeStatsPageHref } from "../components/hltv/stats/model.js";
import { decorateStats, mountStatistics, statsHeader } from "./stats-player.js";
import styles from "../components/hltv/stats/listing.css";

function listingHeader(source, tools) {
  const main = createElement("nav", "md3sl-sections");
  const sub = createElement("nav", "md3sl-categories");
  main.setAttribute("aria-label", "Statistics sections");
  sub.setAttribute("aria-label", "Statistics categories");
  let current;
  let parent;
  for (const item of tools?.querySelectorAll(".sidebar-first-level .sidebar-single-line-item[href]") || []) {
    const href = item.getAttribute("href");
    if (!safeStatsPageHref(href)) continue;
    const link = dataAnchor(href, "", item.textContent.trim());
    const nested = item.querySelector(".sub-tab");
    if (!nested) parent = link;
    if (item.classList.contains("selected")) {
      current = parent;
      link.setAttribute("aria-current", "page");
      parent?.classList.add("is-current");
    }
    (nested ? sub : main).append(link);
  }
  const map = source.querySelector(".stats-match-heatmap > .standard-headline");
  const label = map?.textContent.trim() || current?.textContent.trim();
  const hero = statsHeader(source, tools, label || "Statistics");
  if (main.childElementCount) hero.querySelector(".md3ts-copy").after(main);
  if (sub.childElementCount) hero.append(sub);
  return hero;
}

// Filter the original rows in place. Native sorting, tooltips and result
// links remain attached even when a name is outside the first 40 results.
function addTableSearch(source) {
  const table = source.querySelector(":scope > .stats-table:not(.smartphone-only)");
  const heading = source.querySelector(":scope > .standard-headline, :scope > .stats-headline-pagination");
  if (!table || !heading) return;
  const rows = Array.from(table.tBodies).flatMap(body => Array.from(body.rows));
  if (!rows.length) return;
  const entries = rows.map(row => ({
    row,
    text: [row.textContent, ...Array.from(row.querySelectorAll("img[alt]"), image => image.alt)]
      .join(" ").toLocaleLowerCase()
  }));
  const toolbar = createElement("div", "md3sl-find");
  const search = createNativeControl({ tag: "input", className: "md3sl-query" });
  search.type = "search";
  search.placeholder = "Search this table";
  search.setAttribute("aria-label", "Search loaded statistics");
  const status = createElement("span", "md3sl-count", rows.length + " rows");
  status.setAttribute("role", "status");
  search.addEventListener("input", () => {
    const query = search.value.trim().toLocaleLowerCase();
    let count = 0;
    for (const { row, text } of entries) {
      const match = !query || text.includes(query);
      row.classList.toggle("md3sl-filtered", !match);
      if (match) count++;
    }
    status.textContent = query ? count + " of " + rows.length : rows.length + " rows";
  });
  toolbar.append(status, search);
  const buttons = heading.querySelector(".stats-table-padding-buttons, .stats-table-padding-buttons-pagination");
  if (buttons) buttons.before(toolbar);
  else heading.append(toolbar);
  heading.classList.add("md3sl-heading");
}

// Cache and Cobblestone ship only MR15 in HLTV's all-time calculator.
// Their separate, filter-dependent matrix isn't an all-time data source.
function guardLegacyCalculator(source) {
  const calculator = source.querySelector(".matrix-calculator-container[data-map-id]");
  if (!calculator || !["29", "39"].includes(calculator.dataset.mapId)) return;
  const inputs = Array.from(calculator.querySelectorAll("input[type=number]"));
  const note = createElement("p", "md3sl-probability-note",
    "All-time MR12 probabilities are unavailable for this map. Select MR15 to use the calculator.");
  note.setAttribute("role", "status");
  calculator.before(note);
  let saved;
  function select(rounds) {
    const unavailable = rounds === "12";
    if (unavailable && !saved) {
      saved = inputs.map(input => input.value);
      inputs.forEach(input => { input.value = ""; });
      calculator.querySelectorAll(".matrix-calculator-winpercentage").forEach(cell => { cell.textContent = "–"; });
    } else if (!unavailable && saved) {
      inputs.forEach((input, index) => { input.value = saved[index]; });
      saved = null;
    }
    calculator.hidden = unavailable;
    note.hidden = !unavailable;
  }
  select(inputs[0]?.max);
  // Both sets of MR tabs are synchronized by the site's own click handler.
  // Clear or restore scores before that handler reads them.
  source.addEventListener("click", event => {
    const tab = event.target.closest?.(".sub-navigation-link[data-mr-value]");
    if (tab) select(tab.dataset.mrValue);
  }, true);
}

function decorateListing(source) {
  decorateStats(source);
  addTableSearch(source);
  guardLegacyCalculator(source);
  for (const div of source.querySelectorAll(".sub-navigation-link[data-target]")) {
    div.tabIndex = 0;
    div.setAttribute("role", "button");
    div.addEventListener("keydown", event => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      div.click();
    });
  }
  for (const input of source.querySelectorAll(".matrix-calculator-score:not([disabled])")) {
    input.setAttribute("aria-label", input.placeholder);
  }
  for (const matrix of source.querySelectorAll(".ct-matrix, .t-matrix")) {
    if (!matrix.querySelector("table.stats-matrix")) continue;
    matrix.tabIndex = 0;
    matrix.setAttribute("role", "region");
    matrix.setAttribute("aria-label", "Win probability matrix");
  }
}

export function mountStatsListing() {
  mountStatistics("hltv-md3-stats-listing-root", "Statistics", listingHeader, decorateListing);
  const style = createElement("style", "", styles);
  style.id = "hltv-md3-stats-listing-styles";
  installUserscriptStyle(style);
}
