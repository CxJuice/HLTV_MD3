import { createFilterLayout, createFilterPanel, createFilterField } from '../components/selection/filters.js';
import {createListItem} from "../components/collections/list-item.js";
import { location } from "../core/navigation.js";
import { installStatsLeaderboardsStyles } from "../components/hltv/stats-leaderboards/styles.js";
import { createElement } from "../components/foundation/element.js";
import { createActionLink } from "../components/actions/button.js";
import { sourceText, sourceImage } from "../data/source.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createCard } from "../components/containment/card.js";
import { createList } from "../components/collections/list.js";
import { appendDataImage } from "../components/media/image.js";
import { installStructuralStyles } from "../layout/structural.js";
function rebuildStatsLeaderboards() {
  if (!location.pathname.startsWith("/stats/leaderboards")) return;
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .stats-section.stats-event-leaders");
  const sourceColumns = source?.querySelector(".columns");
  if (!grid || !source || !sourceColumns || document.getElementById("hltv-md3-leaderboards-root")) return;
  installStatsLeaderboardsStyles();
  const root = createElement("main", "md3lb-root");
  root.id = "hltv-md3-leaderboards-root";
  root.setAttribute("aria-label", "Player statistics leaderboards");
  const header = createElement("header", "md3lb-header");
  const title = createElement("h1", "md3lb-title", "Player leaderboards");
  header.append(title, createActionLink("/stats", "md3lb-overview-link", "Statistics overview", { primary: false, compact: false }));
  const sourceMenu = source.querySelector(".stats-top-menu");
  const filtersCard = createFilterPanel({ tag: "section", className: "md3lb-filters" });
  filtersCard.append(createElement("h2", "md3lb-section-title", "Refine results"));
  const filterGrid = createElement("div", "md3lb-filter-grid");
  Array.from(sourceMenu?.querySelectorAll(".stats-sub-navigation-title") || []).forEach((groupSource) => {
    const label = sourceText(groupSource, [".tab-title"]) || "Filter";
    const sourceSelect = groupSource.querySelector("select");
    if (sourceSelect) {
      const field = createFilterField({ className: "md3lb-filter-field" });
      field.append(createElement("span", "md3lb-filter-label", label));
      const control = createNativeControl({ tag: "select", className: "md3lb-select", label: void 0 });
      Array.from(sourceSelect.options).forEach((option) => {
        const href = option.getAttribute("data-link") || "";
        const copy = createNativeControl({ tag: "option", className: "", label: void 0 });
        copy.value = href;
        copy.textContent = option.textContent.replace(/\s+/g, " ").trim();
        if (option.selected) copy.selected = true;
        control.append(copy);
      });
      control.addEventListener("change", () => {
        if (!control.value) return;
        const target = new URL(control.value, location.href);
        if (target.origin === location.origin) location.assign(target.href);
      });
      field.append(control);
      filterGrid.append(field);
      return;
    }
    const mapLinks = Array.from(sourceMenu?.querySelectorAll(".stats-sub-navigation-simple-filter-map-hover a[href]") || []);
    if (!mapLinks.length) return;
    const group = document.createElement("details");
    group.className = "md3lb-map-filter";
    const selected = mapLinks.find((item) => item.classList.contains("active"))?.textContent.trim() || "All";
    const summary = document.createElement("summary");
    summary.append(createElement("span", "", label), createElement("strong", "", selected));
    const options = createElement("div", "md3lb-map-options");
    mapLinks.forEach((item) => {
      const link = dataAnchor(item.getAttribute("href"), "md3lb-map-option", item.textContent.trim());
      if (item.classList.contains("active")) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
      options.append(link);
    });
    group.append(summary, options);
    filterGrid.append(group);
  });
  filtersCard.append(filterGrid);
  const leaderboardGrid = createElement("div", "md3lb-grid");
  Array.from(sourceColumns.querySelectorAll(":scope > .stats-rows")).forEach((column) => {
    Array.from(column.querySelectorAll(":scope > div")).forEach((headingBlock) => {
      const headingSource = headingBlock.querySelector(".standard-headline");
      const listSource = headingBlock.nextElementSibling?.matches(".standard-box") ? headingBlock.nextElementSibling : null;
      if (!headingSource || !listSource) return;
      const metric = createCard({ tag: "section", className: "md3lb-card", label: void 0 });
      const metricHeader = createElement("header", "md3lb-card-header");
      const metricLink = headingSource.querySelector("a[href]");
      metricHeader.append(metricLink ? dataAnchor(metricLink.getAttribute("href"), "md3lb-card-title", headingSource.textContent.trim()) : createElement("h2", "md3lb-card-title", headingSource.textContent.trim()));
      metric.append(metricHeader);
      const list = createList({ tag: "ol", className: "md3lb-list" });
      Array.from(listSource.querySelectorAll(":scope > .leader, :scope > .stats-row.runner-up")).slice(0, 5).forEach((leaderSource, index) => {
        const playerLink = leaderSource.querySelector('.leader-player .leader-name a[href], a[href*="/stats/players/"]');
        if (!playerLink) return;
        const player = dataAnchor(playerLink.getAttribute("href"), "md3lb-player");
        player.append(createElement("span", "md3lb-rank", String(index + 1)));
        const avatar = sourceImage(leaderSource, ".leader-picture", 60);
        if (avatar) appendDataImage(player, avatar, "md3lb-avatar", avatar.alt || "");
        else {
          const fallbackAvatar = createElement("span", "md3lb-avatar md3lb-avatar-fallback", playerLink.textContent.trim().slice(0, 2).toUpperCase());
          fallbackAvatar.setAttribute("aria-hidden", "true");
          player.append(fallbackAvatar);
        }
        const copy = createElement("span", "md3lb-player-copy");
        const name = createElement("strong", "md3lb-player-name", playerLink.textContent.trim());
        const flag = sourceImage(leaderSource, ".leader-player .flag, .flag", 28);
        const teamLink = leaderSource.querySelector('.leader-team a[href], a[href*="/stats/teams/"]');
        const team = teamLink ? dataAnchor(teamLink.getAttribute("href"), "md3lb-team", teamLink.textContent.trim()) : null;
        const teamLogo = sourceImage(leaderSource, ".team-logo:not(.night-only)", 32);
        const nameLine = createElement("span", "md3lb-name-line");
        if (flag) appendDataImage(nameLine, flag, "md3lb-flag", flag.alt || "");
        nameLine.append(name);
        copy.append(nameLine);
        if (team) {
          if (teamLogo) appendDataImage(team, teamLogo, "md3lb-team-logo", "");
          copy.append(team);
        }
        player.append(copy);
        const value = sourceText(leaderSource, [".leader-rating"]) || leaderSource.children[1]?.textContent.replace(/\s+/g, " ").trim() || "";
        if (value) player.append(createElement("span", "md3lb-value", value));
        const item = createListItem({className:"md3lb-list-item",label:undefined});
        item.append(player);
        list.append(item);
      });
      if (list.childElementCount) metric.append(list);
      leaderboardGrid.append(metric);
    });
  });
  root.append(header, filterGrid.childElementCount ? createFilterLayout(leaderboardGrid, filtersCard) : leaderboardGrid);
  grid.classList.add("md3-leaderboards-mounted");
  grid.append(root);
  installStructuralStyles();
}
export {
  rebuildStatsLeaderboards
};
