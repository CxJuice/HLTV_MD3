import { sourceText } from "../data/source.js";
import { createElement } from "../components/foundation/element.js";
import { mountMobileFilters } from "../components/selection/filters.js";
import { buildPlayerFilters } from "../components/hltv/player-explorer/filters.js";
import { buildPlayerDirectory } from "../components/hltv/player-explorer/results.js";
import { installPlayerExplorerStyles } from "../components/hltv/player-explorer/styles.js";

export function rebuildPlayerExplorerPage() {
  const id = "hltv-md3-player-explorer-root";
  if (document.getElementById(id)) return;

  // On direct loads the first list is a skeleton. Wait for HTMX to supply
  // the results before moving any controls out of the source.
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(".contentCol .player-explorer");
  const list = source?.querySelector(".player-explorer-list");
  const table = list?.querySelector(".explorer-table");
  const head = table?.querySelector(":scope > .explorer-head");
  const quick = source?.querySelector(".explorer-quick-filters");
  const advanced = columns?.querySelector(".leftCol .sidebar-box");
  if (!head || !quick || !advanced || table.classList.contains("explorer-skeleton")) return;

  const heading = sourceText(source, [".player-explorer-headline", "h1"]) || "Player explorer";
  const { sidebar, filterCard } = buildPlayerFilters(quick, advanced);
  const directory = buildPlayerDirectory({ source, list, table, head, heading });
  const root = createElement("main", "md3pe-root");
  root.id = id;
  root.setAttribute("aria-label", heading);
  const context = createElement("div", "md3pe-context");
  context.append(sidebar, directory);
  root.append(context);
  mountMobileFilters(directory, filterCard, "players");
  columns.classList.add("md3pe-mounted");
  columns.append(root);
  installPlayerExplorerStyles();
}
