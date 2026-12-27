import { createElement } from "../../foundation/element.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { createNativeButton } from "../../actions/native-button.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage, setPlayerCountry } from "../../media/image.js";
import { sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";

function appendCellContent(target, source) {
  // Extract the visible data without copying HTMX attributes or duplicate day/night logos.
  const image = sourceImage(source, "img", 64);
  if (image) appendDataImage(target, image, "md3p-data-image" + (source.querySelector(".flag") ? " flag" : ""), "");
  const link = source.querySelector("a[href]");
  if (link?.matches('[href^="/player/"]')) setPlayerCountry(target, source.querySelector("img.flag"));
  const href = link && safeProfileHref(link.getAttribute("href"));
  const label = (link || source).textContent.trim();
  target.append(href ? dataAnchor(href, "md3p-data-link", label) : createElement("span", "", label));
  const version = source.querySelector(".rating-version");
  if (version && link) target.append(createElement("small", "md3aw-version", version.textContent.trim()));
}

function eventDetails(source, columns, player) {
  const detail = createElement("tr", "md3aw-detail");
  const cell = createTableCell();
  cell.colSpan = columns;
  detail.append(cell);
  const table = createTable({ className: "md3aw-events", label: player + " award history" });
  const head = table.createTHead().insertRow();
  const body = table.createTBody();
  for (const header of source.querySelectorAll("thead tr:first-child > :is(td,th)")) {
    const copy = header.cloneNode(true);
    copy.querySelectorAll(".tier-filter").forEach(node => node.remove());
    head.append(createTableCell({ tag: "th", scope: "col", label: copy.textContent.trim() }));
  }
  const entries = [];
  for (const event of source.querySelectorAll("table > tbody > tr")) {
    if (!event.cells.length) continue;
    const row = body.insertRow();
    const tier = event.querySelector(".event-tier");
    entries.push({ row, tier });
    for (const data of event.cells) {
      const item = createElement("div", "md3aw-event-cell");
      if (tier && data.contains(tier)) item.append(createElement("span", "md3aw-tier", tier.textContent.trim()));
      appendCellContent(item, data);
      row.insertCell().append(item);
    }
  }
  let active = null;
  for (const filter of source.querySelectorAll(".tier-filter[data-tier-stats]")) {
    const tier = filter.dataset.tierStats;
    const button = createNativeButton({ className: "md3aw-tier", label: filter.textContent.trim() });
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => {
      active?.setAttribute("aria-pressed", "false");
      active = active === button ? null : button;
      active?.setAttribute("aria-pressed", "true");
      for (const entry of entries) entry.row.hidden = Boolean(active && !entry.tier?.classList.contains(tier));
    });
    head.cells[0]?.append(button);
  }
  cell.append(table);
  return detail;
}

function bindExpansion(row, source) {
  let detail;
  const toggle = () => {
    if (!detail) detail = eventDetails(source, row.cells.length, row.cells[0].textContent.trim());
    if (detail.parentNode) detail.remove();
    else row.after(detail);
    row.setAttribute("aria-expanded", String(Boolean(detail.parentNode)));
  };
  const playerId = row.querySelector('a[href*="/player/"]')?.getAttribute("href")?.match(/\/player\/(\d+)/)?.[1];
  if (playerId) {
    const award = source.matches(".mvp-expand") ? "mvp" : "evp";
    row.dataset.md3DisclosureStorageKey = JSON.stringify(["awards", award, playerId]);
  } else row.dataset.md3TransientDisclosure = "true";
  row.tabIndex = 0;
  row.classList.add("md3aw-expandable-row");
  row.setAttribute("aria-expanded", "false");
  if (!source.matches(".hidden,[hidden],[aria-hidden=true]")) toggle();
  row.addEventListener("click", event => {
    if (!event.target.closest("a,button,input,select,textarea")) toggle();
  });
  row.addEventListener("keydown", event => {
    if (event.target !== row || !["Enter", " "].includes(event.key)) return;
    event.preventDefault();
    toggle();
  });
}

export function awardTable(source, label) {
  const wrap = createElement("div", "md3p-data-table-wrap");
  wrap.tabIndex = 0;
  wrap.setAttribute("role", "region");
  wrap.setAttribute("aria-label", label);
  const table = createTable({ className: "md3p-data-semantic-table", label });
  const head = table.createTHead().insertRow();
  for (const item of source.tHead?.rows[0]?.cells || []) {
    const header = createTableCell({ tag: "th", scope: "col", label: item.textContent.trim() });
    if (item.matches("[hx-get],[data-sort]")) {
      const button = createNativeButton({ className: "md3aw-sort", label: header.textContent });
      const params = new URLSearchParams((item.getAttribute("hx-get") || "").split("?")[1] || "");
      button.dataset.focusKey = "sort-" + (params.get("orderKey") || item.cellIndex);
      const direction = item.getAttribute("aria-sort") ||
        (params.get("orderDirection") === "ASC" ? "descending" : "");
      if (direction && direction !== "none") header.setAttribute("aria-sort", direction);
      button.addEventListener("click", () => {
        // This table contains all players for the current filters. Keep an open
        // detail row with its player while reordering the loaded results.
        const column = header.cellIndex;
        const descending = header.getAttribute("aria-sort") !== "descending";
        const rows = Array.from(body.rows).filter(row => row.cells.length > column && row.cells.length > 1);
        const entries = rows.map(row => ({
          row, detail: row.getAttribute("aria-expanded") === "true" ? row.nextElementSibling : null,
          value: Number(row.cells[column].textContent.trim().replace(/,/g, "")) || 0
        }));
        entries.sort((a, b) => descending ? b.value - a.value : a.value - b.value);
        const fragment = document.createDocumentFragment();
        for (const { row, detail } of entries) {
          fragment.append(row);
          if (detail) fragment.append(detail);
        }
        body.append(fragment);
        for (const cell of head.cells) cell.removeAttribute("aria-sort");
        header.setAttribute("aria-sort", descending ? "descending" : "ascending");
      });
      header.replaceChildren(button);
    }
    head.append(header);
  }
  // Expanded histories can contain thousands of links. Only read the selected player's history.
  const body = table.createTBody();
  for (const item of source.tBodies[0]?.rows || []) {
    if (item.matches(".mvp-expand,.evp-expand,.hidden,[hidden],[aria-hidden=true]")) continue;
    const row = body.insertRow();
    for (const data of item.cells) {
      const cell = row.insertCell();
      if (data.colSpan > 1) cell.colSpan = data.colSpan;
      appendCellContent(cell, data);
      const count = Number(cell.textContent);
      if (data.cellIndex > 0 && data.cellIndex < item.cells.length - 1 && count > 0) {
        cell.style.setProperty("--award-weight", Math.min(28, 5 + count * 3) + "%");
      }
    }
    const detail = item.nextElementSibling;
    if (detail?.matches(".mvp-expand,.evp-expand")) bindExpansion(row, detail);
  }
  wrap.append(table);
  return wrap;
}
