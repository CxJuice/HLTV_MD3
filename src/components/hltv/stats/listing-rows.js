import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage } from "../../../data/source.js";
import { safeStatsPageHref } from "./model.js";
import { createTableCell } from "../../collections/table.js";
import { appendDataImage } from "../../media/image.js";

const MAX_SOURCE_ROWS = 200;

export function readStatsRows(sourceTable) {
  return Array.from(sourceTable.querySelectorAll("tbody tr")).slice(0, MAX_SOURCE_ROWS).map((row, originalIndex) => {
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
      cells,
      originalIndex,
      searchText: row.textContent.replace(/\s+/g, " ").trim().toLocaleLowerCase(),
      sortValues: cells.map(({ sortValue }) => sortValue)
    };
  });
}

export function compareStatsRows(a, b, { column, direction }) {
  const first = String(a.sortValues[column] ?? "").trim();
  const second = String(b.sortValues[column] ?? "").trim();
  const firstNumber = Number(first.replace(/[,+\s]/g, ""));
  const secondNumber = Number(second.replace(/[,+\s]/g, ""));
  const bothNumeric = first !== "" && second !== "" && Number.isFinite(firstNumber) && Number.isFinite(secondNumber);
  const comparison = bothNumeric ? firstNumber - secondNumber : first.localeCompare(second, void 0, { numeric: true, sensitivity: "base" });
  return comparison * direction || a.originalIndex - b.originalIndex;
}

function visibleSourceImages(images, darkTheme) {
  return images.filter((image) => {
    if (image.closest('[hidden],.hidden,[aria-hidden="true"]')) return false;
    if (image.classList.contains("day-only") && darkTheme) return false;
    if (image.classList.contains("night-only") && !darkTheme) return false;
    return true;
  });
}

function appendSourceImage(target, sourceImageNode) {
  const kind = sourceImageNode.classList.contains("flag") ? "flag" : "icon";
  const imageData = sourceImage(sourceImageNode, null, kind === "flag" ? 24 : 36);
  if (!imageData) return;
  const image = appendDataImage(target, imageData, "md3sl-" + kind, kind === "flag" ? "" : imageData.alt);
  if (image && kind === "flag") image.setAttribute("aria-hidden", "true");
}

export function createStatsRow(sourceRowData, columns) {
  const row = document.createElement("tr");
  const darkTheme = document.documentElement.dataset.hltvMd3Theme === "dark";
  sourceRowData.cells.forEach(({ sourceCell, links, standaloneImages, linkedImages }, columnIndex) => {
    const cell = createTableCell({ tag: "td", className: "", label: void 0 });
    const sourceLinks = links.filter((link) => !link.closest('[hidden],.hidden,[aria-hidden="true"]'));
    const standalone = visibleSourceImages(standaloneImages, darkTheme);
    standalone.slice(0, 2).forEach((image) => appendSourceImage(cell, image));
    if (sourceLinks.length) {
      const entityList = createElement("div", "md3sl-entities");
      sourceLinks.slice(0, 4).forEach((sourceLink) => {
        const href = safeStatsPageHref(sourceLink.getAttribute("href"));
        const linkedVisibleImages = visibleSourceImages(linkedImages.get(sourceLink) || [], darkTheme).slice(0, 1);
        const label = sourceLink.textContent.replace(/\s+/g, " ").trim() || linkedVisibleImages[0]?.alt || sourceCell.getAttribute("data-sort") || "";
        if (!href && !label && !linkedVisibleImages.length) return;
        const link = dataAnchor(href, "md3sl-entity", "");
        linkedVisibleImages.forEach((image) => appendSourceImage(link, image));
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
}
