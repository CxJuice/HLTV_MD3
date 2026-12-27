import { mountMobileFilters } from "../components/selection/filters.js";
import { createPageRoot, createPageLayout } from "../layout/page-root.js";
import { sourceText } from "../data/source.js";
import { buildTransferRecord } from "../components/hltv/transfers/transfer-record.js";
import { installGenericPageStyles } from "../components/hltv/generic/styles.js";
import { installTransfersStyles } from "../components/hltv/transfers/styles.js";
import { createElement } from "../components/foundation/element.js";
import { buildTransfersPagination } from "../components/hltv/transfers/pagination.js";
import { buildTransfersFilterPanel } from "../components/hltv/transfers/filter-panel.js";
import { createCard } from "../components/containment/card.js";
import { isHiddenThemeVariant } from "../components/hltv/profile/model.js";
import { buildVrsRelatedWidget } from "../components/hltv/vrs-invites/vrs-related-widget.js";
function rebuildTransfersPage() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .transfer");
  if (!columns || !source || document.getElementById("hltv-md3-transfers-root")) return;
  const title = sourceText(source, [".transfer-pagination-top h1", "h1"]) || "Counter-Strike transfers";
  const rows = Array.from(source.querySelectorAll(".transfer-row")).map(buildTransferRecord);
  if (!rows.length) return;
  installGenericPageStyles();
  installTransfersStyles();
  const root = createPageRoot("transfers", "md3t-root", title, "/transfers");
  const { layout, main } = createPageLayout("md3t");
  const header = createElement("header", "md3t-header md3t-card");
  header.append(createElement("h1", "md3t-title", title));
  const count = createElement("span", "md3t-count", rows.length + " transfers on this page");
  const topPagination = buildTransfersPagination(source);
  const tools = createElement("div", "md3t-tools");
  tools.append(count);
  if (topPagination) tools.append(topPagination);
  header.append(tools);
  main.append(header);
  const filters = buildTransfersFilterPanel(source);
  const list = createElement("div", "md3t-records");
  list.setAttribute("aria-label", "Transfer records");
  let activeDate = "";
  let dayRecords = null;
  rows.forEach(({ record, date, timestamp }) => {
    if (date !== activeDate) {
      activeDate = date;
      const day = createCard({ tag: "section", className: "md3t-day md3t-card", label: void 0 });
      const heading = createElement("h2", "md3t-day-title");
      heading.append(timestamp || date);
      day.append(heading);
      dayRecords = createElement("div", "md3t-day-records");
      day.append(dayRecords);
      list.append(day);
    }
    dayRecords?.append(record);
  });
  const bottomPagination = buildTransfersPagination(source);
  if (bottomPagination) list.append(bottomPagination);
  main.append(list);
  const infoHeading = source.querySelector(":scope > h2");
  const infoParagraphs = Array.from(source.querySelectorAll(":scope > p"));
  if (infoHeading && infoParagraphs.length) {
    const info = document.createElement("details");
    info.className = "md3t-about md3t-card";
    info.append(createElement("summary", "md3t-about-title", infoHeading.textContent.replace(/\s+/g, " ").trim()));
    const copy = createElement("div", "md3t-about-copy");
    infoParagraphs.forEach((paragraph) => copy.append(createElement("p", "", paragraph.textContent.replace(/\s+/g, " ").trim())));
    info.append(copy);
    main.append(info);
  }
  const aside = createElement("aside", "md3t-aside");
  if (filters) aside.append(filters);
  aside.setAttribute("aria-label", filters ? "Transfer filters and related information" : "Related HLTV information");
  Array.from(columns.querySelectorAll(":scope > .leftCol aside,:scope > .rightCol aside")).filter((source2) => !isHiddenThemeVariant(source2) && !source2.closest(".hidden")).forEach((source2) => {
    const widget = buildVrsRelatedWidget(source2);
    if (widget) aside.append(widget);
  });
  if (aside.childElementCount) layout.insertBefore(aside, filters ? main : null);
  root.append(layout);
  if (filters) mountMobileFilters(layout, filters, "transfers");
  columns.classList.add("md3-transfer-mounted");
  columns.append(root);
}
export {
  rebuildTransfersPage
};
