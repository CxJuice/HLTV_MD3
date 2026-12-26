import { createElement } from "../../foundation/element.js";
import { createNativeControl } from "../../inputs/native-control.js";
import { dataAnchor } from "../../navigation/link.js";
import { location } from "../../../core/navigation.js";
import { chineseRegion, regionCode } from "../../../data/regions.js";

// Use the same search on the explorer and on stats sidebars. The native
// typeahead only matches English, and may not be mounted after a panel swap.
export function addCountrySearch(body, content, button) {
  const search = content.querySelector("input[data-country-search]");
  if (!search) return;
  let countries;
  try {
    countries = JSON.parse(search.dataset.countrySearch);
    if (!Array.isArray(countries)) return;
  } catch { return; }
  const selected = Array.from(content.querySelectorAll(".filter-country"));
  for (const item of selected) {
    item.querySelector(".flag-align + div")?.classList.add("md3-country-name");
    item.querySelector("a.filter-player-close")?.setAttribute("aria-label", "Remove filter");
  }
  if (selected.length) {
    const first = selected[0].querySelector("img.flag")?.alt || selected[0].querySelector(".md3-country-name")?.textContent;
    const label = selected.length === 1 && first ? first : String(selected.length);
    button.classList.add("is-selected");
    button.append(createElement("span", selected.length === 1 ? "md3so-choice md3-country-name" : "md3so-choice", label));
  }
  const input = createNativeControl({ className: "md3pe-search", ariaLabel: search.placeholder || "Country search" });
  input.type = "search";
  input.placeholder = search.placeholder || "Country search";
  input.autocomplete = "off";
  const matches = createElement("div", "md3pe-matches");
  matches.setAttribute("aria-live", "polite");
  let index;
  input.oninput = () => {
    matches.replaceChildren();
    const term = input.value.trim().toLowerCase();
    if (!term) return;
    // Read the committed route at input time, preserving repeated filters.
    const params = new URLSearchParams(location.search);
    params.delete("offset");
    const active = new Set(params.getAll("country"));
    index ??= Array.from(new Set(countries.filter(name => typeof name === "string" && name.trim())), name => {
      const code = regionCode(name);
      return { name, en: name.trim().toLowerCase(), code: code?.toLowerCase(), zh: chineseRegion(name) };
    });
    const exact = item => item.code === term || item.en === term || item.zh === term;
    const options = index.filter(({ name, en, zh, code }) =>
      !active.has(name) && (code === term || en.includes(term) || zh.includes(term)));
    options.sort((a, b) => Number(exact(b)) - Number(exact(a)));
    for (const { name } of options.slice(0, 10)) {
      const next = new URLSearchParams(params);
      next.append("country", name);
      matches.append(dataAnchor(location.pathname + "?" + next, "md3-filter-option md3-country-name", name));
    }
    if (!options.length) matches.append(createElement("span", "", "No results found"));
  };
  input.onkeydown = event => {
    if (event.isComposing || !["Enter", "ArrowDown"].includes(event.key)) return;
    event.preventDefault();
    const first = matches.querySelector("a");
    if (event.key === "Enter") first?.click();
    else first?.focus();
  };
  body.replaceChildren(input, matches, ...selected);
}
