import { placementLabel } from "../placement.js";
import { createListItem } from "../../collections/list-item.js";
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { createCard } from "../../containment/card.js";
import { dataAnchor } from "../../navigation/link.js";
import { createList } from "../../collections/list.js";
import { nodeText } from "../../foundation/text.js";

function createRecordCard(summarySource) {
  const title = sourceText(summarySource, ["h3", ".most-top-x-title"]) || "Top appearances";
  const card = createCard({ tag: "article", className: "md3t-card md3t-summary-card" });
  card.append(createElement("h3", "md3t-summary-title", title));
  const list = createList({ tag: "ol", className: "md3t-summary-list" });
  summarySource.querySelectorAll(".most-top-x-row").forEach((row, index) => {
    const linkSource = row.querySelector("a[href]");
    const href = safeProfileHref(linkSource?.getAttribute("href"));
    const label = nodeText(linkSource);
    if (!label) return;
    const item = createListItem({ className: "md3t-summary-row" });
    const rank = createElement("span", "md3t-summary-rank");
    rank.append(placementLabel(index + 1));
    item.append(rank);
    item.append(href ? dataAnchor(href, "md3t-summary-player", label) : createElement("span", "md3t-summary-player", label));
    const value = sourceText(row, [".most-top-x-value", ".top-x-value"]);
    if (value) item.append(createElement("strong", "md3t-summary-value", value));
    list.append(item);
  });
  if (list.childElementCount) card.append(list);
  return card;
}

export function appendRecords(root, sourceAppearance) {
  const summarySources = sourceAppearance?.querySelectorAll(".most-top-x-wrapper");
  if (!summarySources?.length) return;
  const summarySection = createElement("section", "md3t-summary-section");
  summarySection.append(createElement("h2", "md3t-section-title", "Records and appearances"));
  const summaryGrid = createElement("div", "md3t-summary-grid");
  for (const item of summarySources) summaryGrid.append(createRecordCard(item));
  summarySection.append(summaryGrid);
  root.append(summarySection);
}

export function appendAwardInformation(root, source) {
  const information = source.querySelectorAll(":scope > .side-by-side");
  if (!information.length) return;
  const infoSection = createElement("section", "md3t-info-section");
  infoSection.append(createElement("h2", "md3t-section-title", "About the award"));
  const infoGrid = createElement("div", "md3t-info-grid");
  information.forEach((infoSource) => {
    const title = sourceText(infoSource, ["h2", "h3", ".standard-headline"]);
    const paragraphs = Array.from(infoSource.querySelectorAll("p")).map(nodeText).filter(Boolean);
    const description = paragraphs.join(" ") || infoSource.textContent.replace(title, "").replace(/\s+/g, " ").trim();
    if (!title || !description) return;
    const card = createCard({ tag: "article", className: "md3t-card md3t-info-card" });
    card.append(createElement("h3", "md3t-info-title", title), createElement("p", "md3t-info-copy", description));
    infoGrid.append(card);
  });
  if (infoGrid.childElementCount) {
    infoSection.append(infoGrid);
    root.append(infoSection);
  }
}
