// Ratings tables combine textual identity columns (sometimes just crests)
// with decimal, signed and percentage values. HLTV's numeric comparator sets
// the opposite aria-sort from the displayed order. Sort the existing rows so
// links, tooltips, the search index and local pagination retain their nodes.
export function installStatsSort(table, career = false) {
  const head = table.tHead;
  const body = table.tBodies[0];
  if (!head || !body?.rows.length || table.tBodies.length !== 1 || head.querySelector("a[href]")) return;
  // FTU has a separate spanning row for Firepower, Teamwork and Utility.
  const headers = head.rows[head.rows.length - 1];
  if (!headers || headers.cells.length !== body.rows[0].cells.length) return;
  const cells = headers.querySelectorAll("th:not([data-sort-method=none])");
  const names = ".playerCol,.playerColSmall,.teamCol,.teamCol-teams-overview,.factor-team";
  for (const cell of cells) {
    cell.classList.add("md3ts-sort");
    cell.tabIndex = 0;
  }
  function value(td, text) {
    const raw = career ? (td?.querySelector(".stat-rating") || td)?.textContent :
      td?.getAttribute("data-sort") ?? td?.textContent;
    const v = raw?.trim();
    if (!v || /^(?:-|–|—|N\/A)$/i.test(v)) return null;
    if (text) return v;
    // Flash duration columns use seconds, e.g. "1.71s".
    const n = Number(v.replace(/,/g, "").replace(/(\d)[%s]$/, "$1"));
    return Number.isFinite(n) ? n : null;
  }
  const rating = headers.querySelector("th.ratingCol,th.ratingCol-teams-overview,th.attribute-score-col,th.flash-success,th.pistolRW");
  if (!career && rating && body.rows.length > 1 && !head.querySelector("[aria-sort]")) {
    // Only mark the default when the received order actually agrees.
    let previous = Number.POSITIVE_INFINITY;
    let descending = true;
    for (const row of body.rows) {
      const n = value(row.cells[rating.cellIndex], false);
      if (n === null || n > previous) { descending = false; break; }
      previous = n;
    }
    if (descending) rating.setAttribute("aria-sort", "descending");
  }
  function sort(event) {
    if (event.type === "keydown" && event.key !== "Enter" && event.key !== " ") return;
    const cell = event.target.closest("th.md3ts-sort");
    if (!cell || event.target.closest("a,button")) return;
    const column = cell.cellIndex;
    const text = cell.matches(names) || body.rows[0].cells[column].matches(names);
    const rows = Array.from(body.rows, row => ({ row, v: value(row.cells[column], text) }));
    // Unknown compound statistics still belong to their original comparator.
    if (!career && !rows.some(item => item.v !== null)) return;
    event.preventDefault();
    event.stopPropagation();
    const order = cell.getAttribute("aria-sort");
    const ascending = order ? order === "descending" : text;
    const compare = text ? new Intl.Collator("en", { sensitivity: "base" }).compare : (a, b) => a - b;
    rows.sort((a, b) => a.v === null || b.v === null ? (a.v === null) - (b.v === null) :
      ascending ? compare(a.v, b.v) : compare(b.v, a.v));
    body.append(...rows.map(item => item.row));
    for (const other of cells) other.removeAttribute("aria-sort");
    cell.setAttribute("aria-sort", ascending ? "ascending" : "descending");
  }
  head.addEventListener("click", sort, true);
  head.addEventListener("keydown", sort, true);
}
