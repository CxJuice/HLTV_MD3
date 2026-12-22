import { mountMobileFilters } from '../components/selection/filters.js';
import { createNativeButton } from "../components/actions/native-button.js";
import { createMaterialSegmentedButton, createMaterialSegmentedSet } from "../components/selection/segmented-button.js";
import { createElement } from "../components/foundation/element.js";
import { createIcon } from "../components/foundation/svg.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText, sourceImage } from "../data/source.js";
import { createCard } from "../components/containment/card.js";
import { createPillAction, createActionLink } from "../components/actions/button.js";
import { buildRankingTeamCard, buildRankingLineup } from "../components/hltv/ranking/team-card.js";
import { buildRankingNavigation } from "../components/hltv/ranking/navigation.js";
import { buildRankingFilters } from "../components/hltv/ranking/filters.js";
import { installRankingStyles, installWorldRankingDetailsStyles, installValveRankingDetailsStyles } from "../components/hltv/ranking/styles.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { pageFrame, pageListen } from "../core/resources.js";
import { createTable, createTableCell } from "../components/collections/table.js";

import { isHiddenThemeVariant } from "../components/hltv/profile/model.js";
import { appendDataImage } from "../components/media/image.js";
function rebuildRankingTeams({ valveRanking = false } = {}) {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .ranking");
  if (!grid || !source || document.getElementById("hltv-md3-ranking-root")) return;
  const rowSources = Array.from(source.querySelectorAll(".ranked-team")).filter((row) => !row.closest(".hidden,[hidden]"));
  if (!rowSources.length) return;
  // Hide the source list before the first lineup reads its computed team color.
  installRankingStyles();
  grid.classList.add("md3-ranking-mounted");
  const root = createElement("main", "md3-ranking-root");
  root.id = "hltv-md3-ranking-root";
  root.setAttribute("aria-label", "Counter-Strike team rankings");
  const layout = createElement("div", "md3r-layout");
  const main = createElement("div", "md3r-main");
  const intro = createElement("section", "md3r-intro");
  const filters = buildRankingFilters(source);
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
  main.append(intro);
  const list = createCard({ tag: "section", className: "md3r-list-card", label: void 0 });
  list.setAttribute("aria-label", "Team rankings");
  let rowCursor = 0;
  const teamId = valveRanking ? new URLSearchParams(location.search).get('teamId')
    : normalizeRoutePath(location.pathname).match(/^\/ranking\/teams\/\d{4}\/[a-z]+\/\d{1,2}\/(\d+)$/i)?.[1];
  const targetIndex = /^\d+$/.test(teamId) ? rowSources.findIndex(row =>
    row.querySelector('.moreLink[href*="/team/"]')?.pathname.split('/')[2] === teamId
  ) : -1;
  const moreRows = createPillAction({ label: "Show more teams", className: "md3r-more", primary: false, compact: false });
  moreRows.type = "button";
  const appendRankingBatch = () => {
    const end = Math.min(Math.max(rowCursor + 50, targetIndex + 1), rowSources.length);
    const batch = document.createDocumentFragment();
    for (; rowCursor < end; rowCursor += 1) {
      const row = buildRankingTeamCard(rowSources[rowCursor], rowCursor === targetIndex);
      if (row) batch.append(row);
    }
    list.append(batch);
    const remaining = rowSources.length - rowCursor;
    moreRows.textContent = remaining ? "Show more teams (" + remaining + ")" : "All teams shown";
    moreRows.disabled = remaining === 0;
    moreRows.hidden = remaining === 0;
  };
  moreRows.addEventListener("click", appendRankingBatch);
  appendRankingBatch();
  main.append(list);
  if (rowCursor < rowSources.length) main.append(moreRows);
  const description = source.querySelector(".description-box");
  if (description) {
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
  layout.append(main);
  if (filters) layout.prepend(filters);
  root.append(layout);
  mountMobileFilters(layout, filters, 'rankings');
  grid.append(root);
  const target = list.querySelector('.md3r-team-card.is-target');
  if (target && !location.hash) {
    const center = () => {
      if (target.isConnected) target.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
    // SPA navigation sets its scroll position after the page builder runs.
    target.dataset.md3InitialTarget = 'true';
    if (document.documentElement.dataset.hltvMd3SpaPhase !== 'render') pageFrame(center);
    // Keep a visible team on screen across the mobile breakpoint, without
    // dragging readers back after they have moved on to another team.
    const mobile = window.matchMedia('(max-width: 720px)');
    let compact = mobile.matches;
    let inView = true;
    let repositioning = false;
    pageListen(window, 'scroll', () => {
      // Chrome can clamp scrollY to the shorter desktop list before the
      // breakpoint change event. Ignore that intermediate position.
      if (repositioning || mobile.matches !== compact) return;
      const rect = target.getBoundingClientRect();
      inView = rect.bottom > 64 && rect.top < window.innerHeight - 64;
    }, { passive: true });
    pageListen(mobile, 'change', () => {
      compact = mobile.matches;
      if (!inView) return;
      repositioning = true;
      pageFrame(() => {
        // Wait for the new row heights before positioning the list.
        pageFrame(() => {
          center();
          repositioning = false;
        });
      });
    });
  }
}
function rebuildWorldRankingDetailsPage() {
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
  const root = createElement("main", "md3wd-root");
  root.id = "hltv-md3-world-ranking-details-root";
  root.dataset.hltvMd3Route = route;
  root.setAttribute("aria-label", sourceTitle);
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
  const copyCellNode = (target, node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.nodeValue.replace(/\s+/g, " ");
      if (text.trim()) target.append(document.createTextNode(text));
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.matches("a[href]")) {
      const link = dataAnchor(node.getAttribute("href"), "md3wd-table-link");
      const label = node.textContent.replace(/\s+/g, " ").trim() || Array.from(node.querySelectorAll("img")).map((image) => image.alt.trim()).find(Boolean) || node.getAttribute("title") || "Open related page";
      link.textContent = label;
      target.append(link);
      return;
    }
    if (node.matches("img, svg, .stats-table-padding-buttons")) return;
    Array.from(node.childNodes).forEach((child) => copyCellNode(target, child));
  };
  const buildTableCard = (tableSource, heading, cardClass, countLabel) => {
    const section = createCard({ tag: "section", className: "md3wd-card " + (cardClass || ""), label: void 0 });
    const cardHeader = createElement("header", "md3wd-card-header");
    cardHeader.append(createElement("h2", "md3wd-card-title", heading));
    const sourceRows = Array.from(tableSource.querySelectorAll("tbody tr"));
    const unit = sourceRows.length === 1 ? (countLabel === "matches" ? "match" : "event") : countLabel;
    cardHeader.append(createElement("span", "md3wd-count", `${sourceRows.length} ${unit}`));
    const scroller = createElement("div", "md3wd-table-scroll");
    scroller.tabIndex = 0;
    scroller.setAttribute("role", "region");
    scroller.setAttribute("aria-label", heading + " table; scroll horizontally for more columns");
    const table = createTable({ className: "md3wd-table", label: heading });
    table.setAttribute("data-density", "comfortable");
    const head = document.createElement("thead");
    const headerRow = document.createElement("tr");
    const labels = Array.from(tableSource.querySelectorAll("thead th"), th => th.textContent.replace(/\s+/g, " ").trim());
    const columns = labels.map(label => label === "#" ? "place" : label.toLowerCase());
    if (columns.join() === "place,event,lineup,relevance") table.classList.add("md3wd-event-table");
    labels.forEach((label, index) => {
      const cell = createTableCell({ tag: "th", label, scope: "col" });
      if (columns[index]) cell.dataset.column = columns[index];
      if (columns[index] === "place") cell.setAttribute("aria-label", "Placement");
      headerRow.append(cell);
    });
    head.append(headerRow);
    const body = document.createElement("tbody");
    sourceRows.forEach((sourceRow) => {
      const row = document.createElement("tr");
      Array.from(sourceRow.cells).forEach((sourceCell, index) => {
        const cell = createTableCell({ tag: "td", className: "", label: void 0 });
        const column = columns[index];
        if (column) cell.dataset.column = column;
        const cellContent = createElement("span", "md3wd-cell-content");
        Array.from(sourceCell.childNodes).forEach((child) => copyCellNode(cellContent, child));
        const value = cellContent.textContent.trim();
        if (column === "place" && /^(1st|2nd|3rd)$/.test(value)) cellContent.dataset.place = value;
        if (column === "relevance" && /^\d+(?:\.\d+)?\s*%$/.test(value)) {
          const meter = createElement("span", "md3wd-meter");
          meter.setAttribute("aria-hidden", "true");
          meter.style.setProperty("--relevance", Math.min(100, Number.parseFloat(value)) + "%");
          cellContent.prepend(meter);
        }
        if (cellContent.childNodes.length) cell.append(cellContent);
        row.append(cell);
      });
      body.append(row);
    });
    table.append(head, body);
    scroller.append(table);
    section.append(cardHeader, scroller);
    return { section, table };
  };
  const rankingCard = buildTableCard(sourceTables[0], "Ranking calculation inputs", "md3wd-ranking-card", "events");
  content.append(rankingCard.section);
  const formHeading = sourceText(sourceHeadings[1], ["span"]) || "Matches included in Form subranking";
  const formCard = buildTableCard(sourceTables[1], formHeading, "md3wd-form-card", "matches");
  const densityGroup = createMaterialSegmentedSet({ className: "md3wd-density-group", ariaLabel: "Match table density" });
  const sourceDensityButtons = sourceHeadings[1]?.querySelector(".stats-table-padding-buttons");
  const densityOptions = [
    { key: "compact", className: "stats-table-small-padding", label: "Compact" },
    { key: "comfortable", className: "stats-table-medium-padding", label: "Comfortable" },
    { key: "spacious", className: "stats-table-large-padding", label: "Spacious" }
  ];
  const activeDensity = densityOptions.find(option => sourceDensityButtons?.querySelector("." + option.className + ".active"));
  formCard.table.dataset.density = activeDensity?.key || "comfortable";
  densityOptions.forEach((option) => {
    const sourceButton = sourceDensityButtons?.querySelector("." + option.className);
    const button = createMaterialSegmentedButton({ className: "md3wd-density-button", label: option.label, selected: option.key === formCard.table.dataset.density });
    button.dataset.density = option.key;
    button.addEventListener("click", () => {
      sourceButton?.click();
      formCard.table.dataset.density = option.key;
      for (const choice of densityGroup.children) choice.selected = choice === button;
    });
    densityGroup.append(button);
  });
  formCard.section.querySelector(".md3wd-card-header").append(densityGroup);
  content.append(formCard.section);
  const lanHeading = sourceHeadings[2]?.textContent.trim() || "Events included in Recent LANs subranking";
  const lanCard = buildTableCard(sourceTables[2], lanHeading, "md3wd-lan-card", "events");
  content.append(lanCard.section);
  root.append(hero, content);
  columns.classList.add("md3wd-mounted");
  columns.append(root);
  installWorldRankingDetailsStyles();
}
function rebuildValveRankingDetailsPage() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .valve-ranking-details");
  if (!columns || !source || document.getElementById("hltv-md3-valve-ranking-details-root")) return;
  const title = sourceText(source, [".standard-headline"]) || "Valve ranking details";
  const teamHeader = source.querySelector(".ranking-header");
  const teamLine = teamHeader?.querySelector(".teamLine");
  const teamName = sourceText(teamLine, [".name"]) || "Ranked team";
  const rank = sourceText(teamHeader, [".position"]) || "—";
  const rawPoints = sourceText(teamLine, [".points"]);
  const points = rawPoints.match(/\(([^)]*points?)\)/i)?.[1] || rawPoints.replace(/All teams get an additional.*$/i, "").trim();
  const region = sourceText(teamLine, [".region"]);
  const teamLogoSource = Array.from(teamHeader?.querySelectorAll(".team-logo img") || []).find((image) => !isHiddenThemeVariant(image));
  const groups = Array.from(source.querySelectorAll(".details-matches"));
  const metricSources = Array.from(source.querySelectorAll(".detail-boxes .detail-box"));
  if (!teamHeader || !groups.length || !metricSources.length) return;
  const root = createElement("main", "md3vd-root");
  root.id = "hltv-md3-valve-ranking-details-root";
  root.dataset.hltvMd3Route = normalizeRoutePath(location.pathname);
  root.setAttribute("aria-label", title);
  const hero = createElement("header", "md3vd-hero");
  const heroCopy = createElement("div", "md3vd-hero-copy");
  heroCopy.append(createElement("p", "md3vd-eyebrow", "Valve ranking / teams"), createElement("h1", "md3vd-title", title));
  const listHref = normalizeRoutePath(location.pathname).replace("/teams/details/", "/teams/");
  hero.append(heroCopy, createActionLink(listHref, "md3vd-back-link", "Back to ranking", { primary: false, compact: false }));
  const teamCard = createCard({ tag: "section", className: "md3vd-team-card", label: void 0 });
  teamCard.setAttribute("aria-label", teamName + " ranking summary");
  const identity = createElement("div", "md3vd-team-identity");
  identity.append(createElement("span", "md3vd-rank", rank));
  const teamLogo = sourceImage(teamLogoSource, null, 96);
  if (teamLogo) appendDataImage(identity, teamLogo, "md3vd-team-logo", teamName);
  const teamCopy = createElement("div", "md3vd-team-copy");
  teamCopy.append(createElement("h2", "md3vd-team-name", teamName));
  const meta = createElement("div", "md3vd-team-meta");
  if (points) meta.append(createElement("span", "md3vd-chip", points));
  if (region) meta.append(createElement("span", "md3vd-chip md3vd-region", region));
  teamCopy.append(meta);
  identity.append(teamCopy);
  teamCard.append(identity);
  const lineup = Array.from(source.querySelectorAll(".lineup a[href]"), player => ({
    player, name: sourceText(player, [".nick"]) || player.title || "Player"
  }));
  if (lineup.length) {
    const players = buildRankingLineup(lineup, teamHeader.closest(".ranked-team") || teamHeader, teamLogoSource, teamLogo);
    players.setAttribute("aria-label", "Current team lineup");
    teamCard.append(players);
  }
  const metrics = createElement("nav", "md3vd-metrics");
  metrics.setAttribute("aria-label", "Ranking score components");
  const detailPanel = createElement("div", "md3vd-detail-panel");
  const renderDetail = (index) => {
    const sourceMetric = metricSources[index];
    const sourceGroup = groups[index];
    if (!sourceMetric || !sourceGroup) return;
    sourceMetric.click();
    Array.from(metrics.querySelectorAll(".md3vd-metric")).forEach((button, buttonIndex) => {
      const active = buttonIndex === index;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    detailPanel.replaceChildren();
    const dataCard = createCard({ tag: "section", className: "md3vd-data-card", label: void 0 });
    const heading = sourceText(sourceGroup, [".standard-headline"]) || "Ranking component data";
    dataCard.append(createElement("h2", "md3vd-data-title", heading));
    const explanation = sourceGroup.querySelector(".detail-explain");
    if (explanation) {
      const help = document.createElement("details");
      help.className = "md3vd-explanation";
      help.append(createElement("summary", "", "How this score is calculated"));
      help.append(createElement("div", "md3vd-explanation-copy", explanation.textContent.replace(/\s+/g, " ").trim()));
      dataCard.append(help);
    }
    const sourceTable = sourceGroup.querySelector("table");
    if (sourceTable) {
      const scroll = createElement("div", "md3vd-table-scroll");
      scroll.tabIndex = 0;
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", heading + " data table; scroll horizontally for more columns");
      const table = createTable({ className: "md3vd-table" });
      const thead = document.createElement("thead");
      const headerRow = document.createElement("tr");
      Array.from(sourceTable.querySelectorAll("thead th")).forEach((cell) => {
        const th = createTableCell({ tag: "th", className: "", label: cell.textContent.replace(/\s+/g, " ").trim() });
        th.scope = "col";
        headerRow.append(th);
      });
      thead.append(headerRow);
      const tbody = document.createElement("tbody");
      Array.from(sourceTable.querySelectorAll("tbody tr")).forEach((sourceRow) => {
        const row = document.createElement("tr");
        Array.from(sourceRow.cells).forEach((sourceCell) => {
          const cell = createTableCell({ tag: "td", className: "", label: void 0 });
          const cellContent = createElement("span", "md3vd-cell-content");
          const imageSource = Array.from(sourceCell.querySelectorAll("img")).find((image) => !isHiddenThemeVariant(image));
          if (imageSource) {
            const image = sourceImage(imageSource, null, 40);
            if (image) appendDataImage(cellContent, image, "md3vd-table-image", imageSource.alt || "");
          }
          const cellText = sourceCell.textContent.replace(/\s+/g, " ").trim();
          const cellLink = sourceCell.querySelector("a[href]");
          if (cellLink && cellText) cellContent.append(dataAnchor(cellLink.getAttribute("href"), "md3vd-table-link", cellText));
          else if (cellText) cellContent.append(createElement("span", "", cellText));
          if (cellContent.childElementCount) cell.append(cellContent);
          row.append(cell);
        });
        tbody.append(row);
      });
      table.append(thead, tbody);
      scroll.append(table);
      dataCard.append(scroll);
    }
    detailPanel.append(dataCard);
  };
  metricSources.forEach((metric, index) => {
    const headingNode = metric.querySelector(".detail-head");
    const label = (headingNode?.childNodes[0]?.textContent || sourceText(metric, [".detail-head"])).replace(/\s+/g, " ").trim() || "Component " + (index + 1);
    const score = metric.lastElementChild?.textContent?.replace(/\s+/g, " ").trim() || "—";
    const button = createNativeButton({ className: "md3vd-metric", label: void 0 });
    button.type = "button";
    button.setAttribute("aria-pressed", "false");
    button.append(createElement("span", "md3vd-metric-label", label), createElement("strong", "md3vd-metric-score", score));
    button.addEventListener("click", () => renderDetail(index));
    metrics.append(button);
  });
  const content = createElement("div", "md3vd-content");
  content.append(teamCard, metrics, detailPanel);
  root.append(hero, content);
  columns.classList.add("md3vd-mounted");
  columns.append(root);
  installValveRankingDetailsStyles();
  const activeIndex = Math.max(0, groups.findIndex((group) => !group.classList.contains("hidden")));
  renderDetail(activeIndex);
}
export {
  rebuildRankingTeams,
  rebuildValveRankingDetailsPage,
  rebuildWorldRankingDetailsPage
};
