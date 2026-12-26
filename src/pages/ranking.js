import { createPageRoot } from "../layout/page-root.js";
import { mountMobileFilters } from "../components/selection/filters.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { createElement } from "../components/foundation/element.js";
import { createIcon } from "../components/foundation/svg.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText } from "../data/source.js";
import { createActionLink } from "../components/actions/button.js";
import { buildRankingNavigation } from "../components/hltv/ranking/navigation.js";
import { buildRankingFilters } from "../components/hltv/ranking/filters.js";
import { installRankingStyles, installWorldRankingDetailsStyles, installValveRankingDetailsStyles } from "../components/hltv/ranking/styles.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { appendTeamList, trackRankingTarget } from "../components/hltv/ranking/team-list.js";
import { appendWorldRankingTables } from "../components/hltv/ranking/world-tables.js";
import { buildValveTeamSummary, buildValveMetrics } from "../components/hltv/ranking/valve-metrics.js";

function buildRankingIntro(source, valveRanking) {
  const intro = createElement("section", "md3r-intro");
  const navigation = buildRankingNavigation(source);
  if (navigation) intro.append(navigation);
  const header = source.querySelector(".regional-ranking-header");
  const betaLabel = sourceText(header, [".regional-beta-icon"]);
  const rawHeading = sourceText(header, [".regional-ranking-header-text"]) || "Counter-Strike team rankings";
  const heading = betaLabel ? rawHeading.replace(betaLabel, "").trim() : rawHeading;
  const titleRow = createElement("div", "md3r-title-row");
  const titleBlock = createElement("div", "md3r-title-block");
  titleBlock.append(createElement("h1", "md3r-title", heading));
  if (betaLabel) titleBlock.append(createElement("span", "md3r-beta-tag", betaLabel));
  titleRow.append(titleBlock);
  if (header?.querySelector(".pagination-prev,.pagination-next")) {
    const dates = createElement("nav", "md3r-date-nav");
    dates.setAttribute("aria-label", "Ranking dates");
    for (const [direction, action] of [["prev", "Previous"], ["next", "Next"]]) {
      const href = header.querySelector(".pagination-" + direction + "[href]:not(.inactive)")?.getAttribute("href");
      const label = action + (valveRanking ? " day" : " week");
      const arrow = href ? dataAnchor(href, "md3r-date-link") : createNativeButton({ className: "md3r-date-link", disabled: true });
      arrow.dataset.direction = direction;
      arrow.setAttribute("aria-label", label);
      arrow.title = label;
      dates.append(arrow);
    }
    titleRow.append(dates);
  }
  intro.append(titleRow);
  return intro;
}

function appendMethodology(main, description) {
  if (!description) return;
  const help = document.createElement("details");
  help.className = "md3r-methodology";
  const summary = document.createElement("summary");
  summary.textContent = sourceText(description, ["h2", "h3"]) || "How is the ranking calculated?";
  help.append(summary);
  const copy = createElement("div","md3r-methodology-copy");
  for (const block of description.childNodes) {
    if (block.nodeType !== 3 && (block.nodeType !== 1 || block.matches("script,style,br"))) continue;
    const text = block.textContent.trim();
    if (text && text !== summary.textContent) copy.append(createElement(block.matches?.("h1,h2,h3,h4") ? "h3" : "p","",text));
  }
  if (!copy.childElementCount) copy.textContent = description.innerText || description.textContent;
  help.append(copy);
  main.append(help);
}

export function rebuildRankingTeams({ valveRanking = false } = {}) {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .ranking");
  if (!grid || !source || document.getElementById("hltv-md3-ranking-root")) return;
  const rowSources = Array.from(source.querySelectorAll(".ranked-team")).filter((row) => !row.closest(".hidden,[hidden]"));
  if (!rowSources.length) return;
  // Hide the source list before the first lineup reads its computed team color.
  installRankingStyles();
  grid.classList.add("md3-ranking-mounted");
  const root = createPageRoot("ranking", "md3-ranking-root", "Counter-Strike team rankings");
  const layout = createElement("div", "md3r-layout");
  const main = createElement("div", "md3r-main");
  const filters = buildRankingFilters(source);
  main.append(buildRankingIntro(source, valveRanking));
  const list = appendTeamList(main, rowSources, valveRanking);
  appendMethodology(main, source.querySelector(".description-box"));
  layout.append(main);
  if (filters) layout.prepend(filters);
  root.append(layout);
  mountMobileFilters(layout, filters, 'rankings');
  grid.append(root);
  trackRankingTarget(list);
}

export function rebuildWorldRankingDetailsPage() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .ranking-details");
  if (!columns || !source || document.getElementById("hltv-md3-world-ranking-details-root")) return;
  const sourceHeadings = Array.from(source.querySelectorAll(".standard-headline"));
  const sourceTables = Array.from(source.querySelectorAll("table.stats-table"));
  if (sourceTables.length < 3) return;
  const route = normalizeRoutePath(location.pathname);
  const routeMatch = route.match(/^(\/ranking\/teams\/\d{4}\/[a-z]+\/\d{1,2})\/details\/(\d+)$/);
  const sourceTitle = sourceText(source, [":scope > .standard-headline"]) || "Team ranking details";
  const teamName = sourceTitle.match(/\bfor\s+(.+)$/i)?.[1]?.trim() || "Team";
  const period = route.match(/^\/ranking\/teams\/(\d{4})\/([a-z]+)\/(\d+)\//i);
  const periodLabel = period ? `${period[3]} ${period[2][0].toUpperCase() + period[2].slice(1)} ${period[1]}` : "Current ranking period";
  const backHref = routeMatch?.[1] || "/ranking/teams";
  const root = createPageRoot("world-ranking-details", "md3wd-root", sourceTitle, route);
  const hero = createElement("header", "md3wd-hero");
  const heroCopy = createElement("div", "md3wd-hero-copy");
  heroCopy.append(
    createElement("p", "md3wd-eyebrow", "World ranking · " + periodLabel),
    createElement("h1", "md3wd-title", teamName + " ranking breakdown")
  );
  const podium = createIcon("M3 10h5v10H3zm6.5-6h5v16h-5zM16 13h5v7h-5z", { className: "md3wd-podium" });
  const back = createActionLink(backHref, "md3wd-back-link", "Back to ranking");
  const arrow = createIcon("M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.42-1.41L7.83 13H20z");
  arrow.slot = "icon";
  back.append(arrow);
  hero.append(podium, heroCopy, back);
  const content = createElement("div", "md3wd-content");
  appendWorldRankingTables(content, sourceHeadings, sourceTables);
  root.append(hero, content);
  columns.classList.add("md3wd-mounted");
  columns.append(root);
  installWorldRankingDetailsStyles();
}

export function rebuildValveRankingDetailsPage() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .valve-ranking-details");
  if (!columns || !source || document.getElementById("hltv-md3-valve-ranking-details-root")) return;
  const title = sourceText(source, [".standard-headline"]) || "Valve ranking details";
  const teamHeader = source.querySelector(".ranking-header");
  const groups = Array.from(source.querySelectorAll(".details-matches"));
  const metricSources = Array.from(source.querySelectorAll(".detail-boxes .detail-box"));
  if (!teamHeader || !groups.length || !metricSources.length) return;
  const root = createPageRoot("valve-ranking-details", "md3vd-root", title, normalizeRoutePath(location.pathname));
  const hero = createElement("header", "md3vd-hero");
  const heroCopy = createElement("div", "md3vd-hero-copy");
  heroCopy.append(createElement("p", "md3vd-eyebrow", "Valve ranking / teams"), createElement("h1", "md3vd-title", title));
  const listHref = normalizeRoutePath(location.pathname).replace("/teams/details/", "/teams/");
  hero.append(heroCopy, createActionLink(listHref, "md3vd-back-link", "Back to ranking", { primary: false, compact: false }));
  const teamCard = buildValveTeamSummary(source, teamHeader);
  const { metrics, detailPanel, renderDetail } = buildValveMetrics(metricSources, groups);
  const content = createElement("div", "md3vd-content");
  content.append(teamCard, metrics, detailPanel);
  root.append(hero, content);
  columns.classList.add("md3vd-mounted");
  columns.append(root);
  installValveRankingDetailsStyles();
  const activeIndex = Math.max(0, groups.findIndex((group) => !group.classList.contains("hidden")));
  renderDetail(activeIndex);
}
