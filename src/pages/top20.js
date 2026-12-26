import { createPageRoot } from "../layout/page-root.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { installTop20Styles } from "../components/hltv/top20/styles.js";
import { createTop20Header, appendWinners } from "../components/hltv/top20/awards.js";
import { createYearRanking } from "../components/hltv/top20/year-ranking.js";
import { appendRecords, appendAwardInformation } from "../components/hltv/top20/history.js";
import { createAppearances } from "../components/hltv/top20/appearances.js";

export function rebuildTop20Page() {
  const route = normalizeRoutePath(location.pathname);
  const yearRoute = route.match(/^\/players\/top20\/(\d{4})$/);
  const columns = document.querySelector(".colCon");
  const sourceColumn = columns?.querySelector(":scope > .contentCol") || document.querySelector(".contentCol");
  const source = sourceColumn?.querySelector(".top20-page");
  if (!columns || !source || document.getElementById("hltv-md3-top20-root")) return;
  installTop20Styles();
  const root = createPageRoot("top20", "md3t-root", yearRoute ? `HLTV Top 20 ${yearRoute[1]}` : "HLTV Top 20 history", route);

  const table = source.querySelector(".top20-table-wrapper table, .multiple-appearances-table-wrapper table, table");
  const sourceRows = Array.from(table?.querySelectorAll("tbody tr") || []);
  root.append(createTop20Header(source.querySelector(".top20-header"), sourceRows, yearRoute?.[1]));
  if (yearRoute) {
    root.append(createYearRanking(yearRoute[1], sourceRows));
  } else {
    const sourceAppearance = source.querySelector(".multiple-appearances-section");
    appendRecords(root, sourceAppearance);
    if (sourceRows.length) root.append(createAppearances(sourceAppearance, table, sourceRows));
    appendWinners(root, source);
    appendAwardInformation(root, source);
  }

  columns.classList.add("md3t-mounted");
  columns.append(root);
}
