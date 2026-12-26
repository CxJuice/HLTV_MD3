import { createElement } from "../../foundation/element.js";
import { createIcon } from "../../foundation/svg.js";
import { addStatsAgeFilter } from "./age-filter.js";
import { addCountrySearch } from "./country-filter.js";
import { eventTabRouteId, location } from "../../../core/navigation.js";
import { bilingual } from "../../../core/language.js";

// Compare the default and first alternative. Reading a single href would
// mistake an inherited parameter (e.g. csVersion=CS2) for the filter itself.
function statsFilterKey(group, prefix = "") {
  const [first, second] = group.querySelectorAll("a[href]");
  if (!second) return "";
  const base = new URL(first.href).searchParams;
  const alternate = new URL(second.href).searchParams;
  return ["matchType", "playoffMatchType", "startDate", "rankingFilter", "maps", "csVersion", "valveRanked"]
    .find(key => base.get(prefix + key) !== alternate.get(prefix + key)) || "";
}

export function prepareStatsTools(source, tools) {
  const scope = source.querySelector(".stats-filter-chip-option[href]")?.href || location.href;
  const params = new URL(scope).searchParams;
  const events = params.getAll("event");
  const singleEvent = Boolean(eventTabRouteId(scope)) || (events.length === 1 && /^\d+$/.test(events[0]));
  const primary = new Set();
  for (const chips of source.querySelectorAll(".stats-filter-menu > .stats-filter-chips")) {
    const second = chips.closest(".compare-card + .compare-card");
    const scoped = second ? params.getAll("p2event").length === 1 : singleEvent;
    chips.setAttribute("role", "group");
    chips.setAttribute("aria-label", bilingual("Match filters", "比赛筛选"));
    for (const chip of chips.querySelectorAll(":scope > .stats-filter-chip")) {
      const key = statsFilterKey(chip, second ? "p2" : "");
      if (!key) continue;
      primary.add(key);
      // An active restriction remains visible so it can be removed.
      chip.classList.toggle("md3so-event-default", scoped && ["matchType", "startDate", "csVersion"].includes(key));
    }
  }
  if (!tools) return;
  // An event context shifts every sidebar level. Discover boxes by content.
  for (const box of tools.querySelectorAll("#stats-sidebar > .sidebar-box")) {
    if (box.querySelector(".context-item")) box.classList.add("md3so-context");
    if (box.querySelector(".search-input-con")) box.classList.add("md3so-search");
    const versions = box.querySelector(".filter-column-content:has(> a[href*='csVersion=CS2'])");
    if (versions && !box.querySelector(".filter-column-header, .md3so-filter-group") && statsFilterKey(versions) === "csVersion") {
      box.classList.add("md3so-versions");
      const selected = versions.querySelector("a.selected");
      const active = selected && selected !== versions.querySelector("a[href]");
      box.classList.toggle("md3so-duplicate", primary.has("csVersion") || (singleEvent && !active));
    }
  }
  if (!source.parentElement.classList.contains("md3so-index")) prepareEntityTools(tools);
  for (const link of tools.querySelectorAll(".context-item .deselect")) {
    if (!link.hasAttribute("aria-label")) link.setAttribute("aria-label", bilingual("Remove filter", "移除筛选条件"));
    link.querySelector(".fa-times")?.replaceWith(createIcon("M6 6l12 12M6 18L18 6"));
  }
  let index = 0;
  for (const title of tools.querySelectorAll(".filter-column-con > .filter-column-header")) {
    const options = title.nextElementSibling;
    if (!options?.classList.contains("filter-column-content")) continue;
    const button = createElement("button", "md3so-filter-group");
    const valve = statsFilterKey(options) === "valveRanked";
    const selected = options.querySelector("a.selected");
    const active = selected && selected !== options.querySelector("a[href]");
    button.append(createElement("span", "", valve && active ? "Valve" : title.textContent.trim()));
    if (active) {
      button.classList.add("is-selected");
      button.append(createElement("span", "md3so-choice", selected.textContent.trim()));
    }
    if (valve) {
      options.classList.add("md3so-valve");
      button.classList.add("md3so-valve");
      selected?.setAttribute("aria-current", "true");
    }
    button.type = "button";
    options.id ||= "md3so-options-" + index++;
    options.hidden = true;
    options.classList.add("md3so-options");
    addStatsAgeFilter(options, button);
    addCountrySearch(options, options, button);
    button.setAttribute("aria-controls", options.id);
    button.setAttribute("aria-expanded", "false");
    const anchor = createElement("div", "md3so-filter-anchor");
    title.replaceWith(anchor);
    anchor.append(button, options);
  }
  for (const button of tools.querySelectorAll(".md3so-filter-group")) {
    const options = button.nextElementSibling;
    const key = statsFilterKey(options);
    button.hidden = primary.has(key) || (singleEvent && ["matchType", "startDate", "valveRanked"].includes(key) && !button.classList.contains("is-selected"));
    if (button.hidden) {
      options.hidden = true;
      button.setAttribute("aria-expanded", "false");
    }
  }

  const toggle = source.parentElement.querySelector(":scope > .md3ts-toggle");
  toggle.hidden = !tools.querySelector("#stats-sidebar > :not(.md3so-original-nav, .md3so-duplicate)");
  tools.hidden = toggle.hidden || toggle.getAttribute("aria-expanded") !== "true";
}

// A player, event or lineup can each insert another sidebar level. Keep
// the source anchors (including all repeated lineup parameters) in place.
function prepareEntityTools(tools) {
  for (const box of tools.querySelectorAll("#stats-sidebar > .sidebar-box")) {
    const list = box.querySelector(".stats-sidebar:has(> a.sidebar-single-line-item[href])");
    if (!list) continue;
    const links = Array.from(list.querySelectorAll(":scope > a.sidebar-single-line-item[href]"));
    if (links.some(a => /^\/stats\/?$/.test(a.pathname))) {
      box.classList.add("md3ts-browse");
      list.setAttribute("role", "navigation");
      list.setAttribute("aria-label", bilingual("Statistics navigation", "数据导航"));
      const main = new Set(links.filter(a => !a.querySelector(".sub-tab")).map(a => a.href));
      for (const a of links) {
        if (a.querySelector(".sub-tab")) {
          a.classList.add("md3ts-sub-link");
          a.classList.toggle("md3so-duplicate", main.has(a.href));
        }
        if (a.classList.contains("selected")) a.setAttribute("aria-current", "page");
      }
    } else if (links.every(a => new URL(a.href).searchParams.has("minLineupMatch"))) {
      box.classList.add("md3ts-minimum");
      for (const a of links) {
        const count = new URL(a.href).searchParams.get("minLineupMatch");
        if (!/^\d+$/.test(count)) continue;
        a.title = bilingual("At least " + count + " playing", "至少 " + count + " 人上场");
        if (a.textContent !== count) a.textContent = count;
        a.setAttribute("aria-label", a.title);
        if (a.classList.contains("selected")) a.setAttribute("aria-current", "true");
      }
    }
  }
  for (const holder of tools.querySelectorAll(".context-lineup .context-image-holder")) {
    if (holder.querySelector(".md3ts-nick")) continue;
    const image = holder.querySelector("img");
    const name = image?.title || image?.alt;
    if (!name) continue;
    const nick = name.match(/['"](.+)['"]/)?.[1] || name;
    const label = createElement("span", "md3ts-nick", nick);
    label.title = name;
    label.translate = false;
    holder.append(label);
    holder.querySelector(".deselect")?.setAttribute("aria-label", bilingual("Remove ", "移除 ") + nick);
  }
}
