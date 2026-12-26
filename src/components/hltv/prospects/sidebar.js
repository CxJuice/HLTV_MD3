import { createFilterPanel } from "../../selection/filters.js";
import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { nodeText } from "../../foundation/text.js";

function createPanel(title) {
  const panel = createFilterPanel({ tag: "section", className: "md3pros-side-card" });
  panel.append(createElement("h2", "md3pros-side-title", title));
  return panel;
}

export function appendEditions(aside, filterSource) {
  if (!filterSource) return;
  const archiveCard = createPanel("Browse editions");
  filterSource.querySelectorAll(".filter-column-con").forEach((groupSource) => {
    const label = sourceText(groupSource, [".filter-column-header"]);
    const links = groupSource.querySelectorAll('.filter-column-content a[href^="/players/prospects/"]');
    if (!label || !links.length) return;
    const group = createElement("div", "md3pros-edition-group");
    group.append(createElement("h3", "md3pros-edition-label", label));
    const list = createElement("div", "md3pros-edition-links");
    links.forEach((linkSource) => {
      const href = safeProfileHref(linkSource.getAttribute("href"));
      const labelText = nodeText(linkSource);
      if (!href || !labelText) return;
      const link = dataAnchor(href, "md3pros-edition-link" + (linkSource.classList.contains("selected") ? " is-active" : ""), labelText);
      if (linkSource.classList.contains("selected")) link.setAttribute("aria-current", "page");
      list.append(link);
    });
    if (list.childElementCount) {
      group.append(list);
      archiveCard.append(group);
    }
  });
  if (archiveCard.querySelector(".md3pros-edition-group")) aside.append(archiveCard);
}

function readCountries(input, counts) {
  const data = input?.getAttribute("data-country-search");
  if (data) {
    try {
      const values = JSON.parse(data);
      if (Array.isArray(values) && values.length) return values;
    } catch {
      // A missing or malformed search index can be rebuilt from the ranked players.
    }
  }
  return Array.from(counts.keys()).sort((a, b) => a.localeCompare(b));
}

export function appendCountryFilter(aside, input, { countryCounts, total, filterByCountry }) {
  const countries = readCountries(input, countryCounts);
  if (!countries.length) return;
  const countryCard = createPanel("Filter by country");
  const select = createNativeControl({ tag: "select", className: "md3pros-country-select" });
  select.setAttribute("aria-label", "Filter prospects by country");
  const allOption = createNativeControl({ tag: "option", className: "", label: `All countries (${total})` });
  allOption.value = "";
  select.append(allOption);
  countries.forEach((country) => {
    const option = createNativeControl({ tag: "option", className: "", label: `${country} (${countryCounts.get(country) || 0})` });
    option.value = country;
    select.append(option);
  });
  const hint = createElement("p", "md3pros-filter-hint", "Choose a country to narrow the Top 50 list.");
  countryCard.append(select, hint);
  select.addEventListener("change", () => filterByCountry(select.value));
  aside.append(countryCard);
}

export function appendSpotlights(aside, spotlightSource) {
  const spotlightRows = spotlightSource?.querySelectorAll(".prospects-spotlight[href]");
  if (!spotlightRows?.length) return;
  const spotlightCard = createPanel("Prospect spotlights");
  const spotlightList = createElement("div", "md3pros-spotlight-list");
  spotlightRows.forEach((itemSource) => {
    const href = safeProfileHref(itemSource.getAttribute("href"));
    if (!href) return;
    const item = dataAnchor(href, "md3pros-spotlight");
    const image = sourceImage(itemSource, "img:not(.flag)", 128);
    if (image) appendDataImage(item, image, "md3pros-spotlight-image", image.alt || "Prospect spotlight");
    const name = sourceText(itemSource, [".prospects-spotlight-name", ".text-ellipsis"]) || nodeText(itemSource);
    const copy = createElement("span", "md3pros-spotlight-copy");
    const flag = sourceImage(itemSource, "img.flag", 36);
    if (flag) appendPlayerFlag(copy, flag, "md3pros-flag");
    copy.append(createElement("strong", "md3pros-spotlight-name", name));
    item.append(copy);
    spotlightList.append(item);
  });
  spotlightCard.append(spotlightList);
  if (spotlightList.childElementCount) aside.append(spotlightCard);
}
