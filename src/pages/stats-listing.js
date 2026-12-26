import { createElement } from "../components/foundation/element.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { PageMutationObserver } from "../core/resources.js";
import { installUserscriptStyle } from "../core/styles.js";
import { createStatsTeamLogos } from "../components/hltv/stats/team-logos.js";
import styles from "../components/hltv/stats/listing.css";

// Some small filtered pools advertise max=0 despite having played maps.
// Keep every positive server limit. Only infer a bound from actual map counts
// when the supplied zero contradicts the rows. Leave an empty pool editable.
function repairMapLimit(source, table, rows) {
  const input = source.querySelector(".stats-min-maps-input[max='0']");
  if (!input) return;
  const column = table.tHead?.querySelector("th.mapsCol,th.mapsCol-teams-overview")?.cellIndex;
  if (column == null) return;
  let max = 0;
  for (const row of rows) {
    const value = Number(row.cells[column]?.textContent.trim().replace(/,/g, ""));
    if (Number.isInteger(value) && value > max) max = value;
  }
  const hint = input.closest(".stats-min-maps-other")?.querySelector(".stats-min-maps-other-max");
  if (max) {
    input.max = String(max);
    if (hint) hint.textContent = "max " + max;
  } else {
    input.removeAttribute("max");
    hint?.remove();
  }
}

// Filter the original rows in place. Native sorting, tooltips and result
// links remain attached even when a name is outside the first 40 results.
function addTableSearch(source) {
  const table = source.querySelector(":scope > .stats-table:not(.smartphone-only)");
  const heading = source.querySelector(":scope > .standard-headline, :scope > .stats-headline-pagination");
  if (!table || !heading) return;
  const rows = Array.from(table.tBodies).flatMap(body => Array.from(body.rows));
  if (table.classList.contains("player-ratings-table")) {
    repairMapLimit(source, table, rows);
    if (!rows.length) {
      const empty = createElement("p", "md3ts-empty", "No results match these filters.");
      empty.setAttribute("role", "status");
      table.after(empty);
    }
  }
  if (!rows.length) return;
  // Do not stack another pager on top of HLTV's server-side pagination.
  const paged = rows.length > 250 && table.tBodies.length === 1 && !source.querySelector(".pagination-component");
  const index = new WeakMap();
  function searchable(row) {
    if (!index.has(row)) index.set(row, [row.textContent, ...Array.from(row.querySelectorAll("img[alt]"), image => image.alt)]
      .join(" ").toLocaleLowerCase());
    return index.get(row);
  }
  const toolbar = createElement("div", "md3sl-find");
  const search = createNativeControl({ tag: "input", className: "md3sl-query" });
  search.type = "search";
  search.placeholder = "Search this table";
  search.setAttribute("aria-label", "Search loaded statistics");
  const status = createElement("span", "md3sl-count", rows.length + " rows");
  status.setAttribute("role", "status");
  const controls = [];
  let offset = 0;
  let limit = 100;
  function update() {
    const query = search.value.trim().toLocaleLowerCase();
    let count = 0;
    // Use the current DOM order, including hidden rows reordered by HLTV.
    for (const row of paged ? Array.from(table.tBodies[0].rows) : rows) {
      const match = !query || searchable(row).includes(query);
      row.classList.toggle("md3sl-filtered", !match || (paged && (count < offset || count >= offset + limit)));
      if (match) count++;
    }
    const text = paged && count > limit ? (offset + 1) + " – " + Math.min(offset + limit, count) + " of " + count :
      (query ? count + " of " : "") + rows.length + " rows";
    status.textContent = text;
    for (const { bar, prev, next, size } of controls) {
      bar.hidden = count <= 100;
      prev.disabled = !offset;
      next.disabled = offset + limit >= count;
      size.value = String(limit);
    }
  }
  search.addEventListener("input", () => { offset = 0; update(); });
  if (paged) {
    for (const bottom of [false, true]) {
      const bar = createElement("div", "md3sl-pager");
      const size = createNativeControl({ tag: "select" });
      size.setAttribute("aria-label", "Rows per page");
      for (const value of [100, 250, rows.length]) {
        const option = createElement("option", "", value === rows.length ? "Show all" : String(value));
        option.value = String(value);
        size.append(option);
      }
      const prev = createNativeButton({ label: "‹" });
      const next = createNativeButton({ label: "›" });
      prev.setAttribute("aria-label", "Previous page");
      next.setAttribute("aria-label", "Next page");
      function change(start) {
        offset = Math.max(0, start);
        update();
        if (bottom) heading.scrollIntoView({ block: "start" });
      }
      size.addEventListener("change", () => { limit = Number(size.value); change(0); });
      prev.addEventListener("click", () => change(offset - limit));
      next.addEventListener("click", () => change(offset + limit));
      bar.append(size, prev, next);
      controls.push({ bar, prev, next, size });
      if (bottom) table.after(bar);
      else toolbar.append(bar);
    }
    new PageMutationObserver(() => { offset = 0; update(); }).observe(table.tBodies[0], { childList: true });
    update();
  }
  const field = createElement("label", "md3sl-search");
  field.append(search);
  toolbar.append(field);
  const buttons = heading.querySelector(".stats-table-padding-buttons, .stats-table-padding-buttons-pagination");
  if (buttons) buttons.before(toolbar);
  else heading.append(toolbar);
  toolbar.before(status);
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

export function createListingDecorator() {
  const teamLogos = createStatsTeamLogos();
  const style = createElement("style", "", styles);
  style.id = "hltv-md3-stats-listing-styles";
  installUserscriptStyle(style);
  return source => {
    decorateListing(source);
    teamLogos(source);
  };
}
