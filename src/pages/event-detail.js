import { createMaterialListItem } from "../components/collections/list-item.js";
import { isEventOverviewRoute } from "../core/routes.js";
import { location, navigationState, buildEventTabContext, buildEventOverviewSummary } from "../core/navigation.js";
import { installEventDetailStyles } from "../components/hltv/event-detail/styles.js";
import { installResultComponentStyles } from "../components/styles/result.js";
import { createElement } from "../components/foundation/element.js";
import { createCard } from "../components/containment/card.js";
import { sourceText, sourceImage } from "../data/source.js";
import { eventSourceJson } from "../components/hltv/event-detail/event-source-json.js";
import { buildEventBracketSections } from "../components/hltv/event-detail/event-bracket-sections.js";
import { dataAnchor } from "../components/navigation/link.js";
import { appendDataImage, appendPlayerFlag } from "../components/media/image.js";
import { createTable, createTableCell } from "../components/collections/table.js";
import { createPillAction, createActionLink } from "../components/actions/button.js";
import { renderEventDataNode } from "../components/hltv/event-detail/event-data-node.js";
import { createCardHeader } from "../components/containment/card-header.js";
import { PageMutationObserver, pageFrame, pageTimeout, PageIntersectionObserver } from "../core/resources.js";
import { createMaterialList } from "../components/collections/list.js";
import { isDark } from "../core/theme.js";
import { appendEventInformation } from "../components/hltv/event-detail/event-information.js";
import { buildEventInviteStakes } from "../components/hltv/event-detail/event-invite-stakes.js";
import { buildEventSwissFlow } from "../components/hltv/event-detail/event-swiss-flow.js";
import { attachExpansion } from "../components/containment/expansion.js";

function rebuildEventDetail(source = document.querySelector(".contentCol .event-page"), columns = source?.closest(".colCon")) {
  if (!isEventOverviewRoute(location.pathname)) return;
  const hub = source?.querySelector(":scope > .event-hub");
  if (!source || !columns || !hub || columns.querySelector("#hltv-md3-event-detail-root")) return;
  installEventDetailStyles();
  installResultComponentStyles();
  const root = createElement("main", "md3ed-root");
  root.id = "hltv-md3-event-detail-root";
  root.setAttribute("aria-label", "Event overview");
  const eventHeader = columns.isConnected && buildEventTabContext(source);
  if (eventHeader) root.append(eventHeader);
  const eventSummary = buildEventOverviewSummary(source);
  if (eventSummary) root.append(eventSummary);
  const links = createElement("nav","md3ed-event-links");
  links.setAttribute("aria-label","Tournament links");
  const seen = new Set();
  const addLink = (href,label,native = false) => {
    if (!href || seen.has(href)) return;
    seen.add(href);
    const link = dataAnchor(href,"md3ed-event-destination",label);
    if (native) link.dataset.hltvMd3NativeNavigation = "true";
    links.append(link);
  };
  const coverageHub = source.querySelector('a.event-page-coverage-hub-container[href^="/major"]');
  if (coverageHub) addLink(coverageHub.getAttribute("href"), coverageHub.textContent.trim() || "Major coverage");
  for (const stage of source.querySelectorAll("a.linked-event[href]")) {
    addLink(stage.getAttribute("href"), sourceText(stage,[".linked-event-title", ".linked-event-name"]) || stage.textContent.trim());
  }
  for (const [selector,hash,label] of [[".toggle-bracket-predict","md3-bracket-picks","Pick’Em · Playoffs"],[".toggle-group-predict","md3-group-picks","Pick’Em · Groups"]]) {
    if (!source.querySelector(selector)) continue;
    const url = new URL(location.href);
    url.searchParams.set("hltv-md3-source","1");
    url.hash = hash;
    addLink(url.href,label,true);
  }
  for (const anchor of source.querySelectorAll("[data-slotted-bracket-prediction-json]")) {
    const href = eventSourceJson(anchor,"data-slotted-bracket-prediction-json")?.compareLink;
    if (typeof href === "string" && href.startsWith("/pickems/")) addLink(href,"Compare to friends",true);
  }
  for (const sticker of source.querySelectorAll("a.sticker-container[href]")) {
    addLink(sticker.getAttribute("href"), (sourceText(sticker,[".sticker-version"]) || "") + " stickers",true);
  }
  if (links.childElementCount) root.append(links);
  const groupPlaySource = source.querySelector(".event-groups-container");
  const swiss = buildEventSwissFlow(groupPlaySource);
  if (swiss) root.append(prepareEventCard(swiss));
  const content = createElement("div", "md3ed-content");
  root.append(content);
  const sections = buildEventContent(source, groupPlaySource, content);
  if (swiss && PageIntersectionObserver && columns.isConnected && !navigationState.spaNavigation &&
      !location.hash && document.documentElement.classList.contains("hltv-md3-startup-pending")) {
    scheduleEventContent(content, sections);
  } else {
    // Tab swaps, anchors and short event pages need their final geometry now.
    while (!sections.next().done) { /* Finish all batches before mounting. */ }
  }
  columns.classList.add("md3ed-mounted");
  columns.append(root);
}

// Keep the placeholder with the event panel, even when a tab swap caches it.
// The page scope cancels pending work on navigation. A tall viewport or a
// restored collapsed Swiss stage brings the first batch forward.
function scheduleEventContent(content, sections) {
  content.setAttribute("aria-busy", "true");
  let started = false;
  const visible = new PageIntersectionObserver(entries => {
    if (entries.some(entry => entry.isIntersecting)) start();
  }, { rootMargin: "480px 0px" });
  function renderBatch() {
    let more = false;
    try {
      more = !sections.next().done;
    } finally {
      if (!more) content.removeAttribute("aria-busy");
    }
    if (more) pageTimeout(renderBatch, 0);
  }
  function start() {
    if (started) return;
    started = true;
    visible.disconnect();
    pageTimeout(renderBatch, 0);
  }
  visible.observe(content);
}

function* buildEventContent(source, groupPlaySource, content) {
  const main = createElement("div", "md3ed-main");
  const side = createElement("aside", "md3ed-side");
  if (groupPlaySource?.querySelector(".group-details-class-id table")) {
    const histories = new WeakMap();
    const setHistoryOpen = (row, expanded) => {
      if (expanded && histories.has(row)) {
        const matches = histories.get(row);
        row.querySelector(".md3ed-group-match-list").append(...matches.map(createSwissMatchCard));
        histories.delete(row);
      }
      row.hidden = !expanded;
    };
    let createSwissMatchCard = function(matchSource) {
      const card = dataAnchor(matchSource.getAttribute("href"), "md3ed-group-match");
      const dateSource = matchSource.querySelector(".group-left [data-unix]");
      const date = createElement("time", "md3ed-group-match-date", sourceText(matchSource, [".group-left"]));
      if (dateSource?.getAttribute("data-unix")) {
        const timestamp = Number(dateSource.getAttribute("data-unix"));
        if (Number.isFinite(timestamp) && timestamp > 0) date.dateTime = new Date(timestamp).toISOString();
      }
      const sides = createElement("span", "md3ed-group-match-sides");
      const teamSources = Array.from(matchSource.querySelectorAll(".group-team.team-1, .group-team.team-2")).slice(0, 2);
      teamSources.forEach((teamSource, index) => {
        const team = createElement("span", "md3ed-group-match-team");
        const image = sourceImage(teamSource, ".group-team-logo:not(.night-only), .group-team-logo", 32);
        if (image) appendDataImage(team, image, "md3ed-group-match-logo", "");
        team.append(createElement("span", "md3ed-group-match-name", teamSource.querySelector(".text-ellipsis")?.textContent.replace(/\s+/g, " ").trim() || image?.alt || "Team"));
        if (index === 1) team.classList.add("is-second");
        sides.append(team);
      });
      const scoreLeft = sourceText(matchSource, [".score-left"]);
      const scoreRight = sourceText(matchSource, [".score-right"]);
      const score = createElement("strong", "md3ed-group-match-score", scoreLeft || scoreRight ? `${scoreLeft || "0"} – ${scoreRight || "0"}` : "vs");
      const series = sourceText(matchSource, [".group-right"]);
      const metadata = createElement("span", "md3ed-group-match-meta");
      if (series) metadata.append(createElement("span", "md3ed-group-match-series", series));
      card.append(date, sides, score);
      if (metadata.childElementCount) card.append(metadata);
      return card;
    }, renderGroupPlayTable = function() {
      tableHost.replaceChildren();
      const sourceTables = Array.from(groupPlaySource.querySelectorAll(".group-details-class-id table"));
      sourceTables.forEach((sourceTable) => {
        const sourceRows = Array.from(sourceTable.querySelectorAll("tr"));
        const swissRows = sourceRows.filter((row) => row.querySelector(".top-row"));
        const table = createTable({ className: "md3ed-content-table md3ed-group-table" });
        if (swissRows.length) {
          const columns2 = ["Team", "M", "RW", "RL", "RD", "Record", "Matches"];
          const thead = createElement("thead", "");
          const headerRow = createElement("tr", "");
          columns2.forEach((label) => {
            const cell = createTableCell({ tag: "th", className: "md3ed-group-cell", label });
            cell.scope = "col";
            headerRow.append(cell);
          });
          thead.append(headerRow);
          const tbody = createElement("tbody", "");
          swissRows.forEach((sourceRow, rowIndex) => {
            const sourceTop = sourceRow.querySelector(".top-row");
            const teamSource = sourceTop?.querySelector(".group-name .team");
            const teamLink = teamSource?.querySelector('a[href*="/team/"]');
            const row = createElement("tr", "md3ed-group-team-row" + (rowIndex % 2 ? " is-alt" : ""));
            const teamCell = createTableCell({ tag: "th", className: "md3ed-group-cell md3ed-group-team-cell", label: void 0 });
            teamCell.scope = "row";
            const teamIdentity = teamLink ? dataAnchor(teamLink.getAttribute("href"), "md3ed-group-team") : createElement("span", "md3ed-group-team");
            const rank = sourceText(teamSource, [".vrs-rank"]);
            if (rank) teamIdentity.append(createElement("span", "md3ed-group-rank", rank));
            const logo = sourceImage(teamSource, ".logo:not(.night-only), .logo", 48);
            if (logo) appendDataImage(teamIdentity, logo, "md3ed-group-team-logo", "");
            teamIdentity.append(createElement("span", "md3ed-group-team-name", teamLink?.textContent.trim() || sourceText(teamSource, [".text-ellipsis"]) || "Team"));
            teamCell.append(teamIdentity);
            row.append(teamCell);
            [".cell-width-m", ".cell-width-rw", ".cell-width-rl", ".cell-width-rd", ".cell-width-record"].forEach((selector) => {
              const value = sourceText(sourceTop, [selector]);
              row.append(createTableCell({ tag: "td", className: "md3ed-group-cell md3ed-group-number", label: value || "—" }));
            });
            const matchSources = Array.from(sourceRow.querySelectorAll('.bottom-row-container a.bottom-row[href*="/matches/"]'));
            const actionCell = createTableCell({ tag: "td", className: "md3ed-group-cell md3ed-group-action-cell", label: void 0 });
            row.append(actionCell);
            tbody.append(row);
            if (matchSources.length) {
              const detailRow = createElement("tr", "md3ed-group-detail-row");
              detailRow.hidden = true;
              const detailCell = createTableCell({ tag: "td" });
              detailCell.colSpan = columns2.length;
              const details = createElement("div", "md3ed-group-match-list");
              details.id = `hltv-md3-group-matches-${rowIndex + 1}`;
              detailCell.append(details);
              detailRow.append(detailCell);
              tbody.append(detailRow);
              histories.set(detailRow, matchSources);
              const rowToggle = createPillAction({ label: `Matches (${matchSources.length})`, className: "md3ed-group-row-toggle", primary: false, compact: true });
              rowToggle.type = "button";
              rowToggle.dataset.matchCount = String(matchSources.length);
              rowToggle.setAttribute("aria-expanded", "false");
              rowToggle.setAttribute("aria-controls", details.id);
              rowToggle.addEventListener("click", () => {
                const expanded = detailRow.hidden;
                setHistoryOpen(detailRow, expanded);
                rowToggle.setAttribute("aria-expanded", String(expanded));
                rowToggle.textContent = expanded ? "Hide matches" : `Matches (${matchSources.length})`;
                const detailRows = Array.from(tableHost.querySelectorAll(".md3ed-group-detail-row"));
                const allExpanded = detailRows.length > 0 && detailRows.every((item) => !item.hidden);
                toggle.setAttribute("aria-expanded", String(allExpanded));
                toggle.textContent = allExpanded ? "Collapse match histories" : "Expand match histories";
              });
              actionCell.append(rowToggle);
            } else {
              actionCell.append(createElement("span", "md3ed-group-no-matches", "—"));
            }
          });
          table.append(thead, tbody);
        } else {
          sourceRows.forEach((sourceRow, rowIndex) => {
            const row = createElement("tr", "");
            Array.from(sourceRow.querySelectorAll(":scope > th, :scope > td")).forEach((sourceCell, cellIndex) => {
              const isHeader = sourceCell.tagName === "TH" || rowIndex === 0;
              const cell = createElement(isHeader || rowIndex > 0 && cellIndex === 0 ? "th" : "td", "md3ed-group-cell");
              if (isHeader) cell.scope = "col";
              else if (cell.tagName === "TH") cell.scope = "row";
              Array.from(sourceCell.childNodes).forEach((child) => {
                const rendered = renderEventDataNode(child);
                if (rendered) cell.append(rendered);
              });
              row.append(cell);
            });
            if (row.childElementCount) table.append(row);
          });
        }
        if (table.childElementCount) {
          const scroll = createElement("div", "md3ed-group-table-scroll");
          scroll.setAttribute("role", "region");
          scroll.setAttribute("aria-label", "Group standings");
          scroll.tabIndex = 0;
          scroll.append(table);
          tableHost.append(scroll);
        }
      });
    };
    const section = createCard({ tag: "section", className: "md3ed-card md3ed-group-play-card", label: void 0 });
    const header = createCardHeader({ title: "Group standings" });
    header.classList.add("md3ed-card-header");
    header.querySelector("h2").classList.add("md3ed-card-title");
    const tableHost = createElement("div", "md3ed-group-table-host");
    tableHost.id = "hltv-md3-group-standings";
    const toggle = createPillAction({ label: "Expand match histories", className: "md3ed-card-action md3ed-group-play-toggle", primary: false, compact: true });
    toggle.type = "button";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", tableHost.id);
    toggle.addEventListener("click", () => {
      const detailRows = Array.from(tableHost.querySelectorAll(".md3ed-group-detail-row"));
      const expand = detailRows.some((row) => row.hidden);
      detailRows.forEach((row) => {
        setHistoryOpen(row, expand);
        const rowToggle = row.previousElementSibling?.querySelector(".md3ed-group-row-toggle");
        if (rowToggle) {
          rowToggle.setAttribute("aria-expanded", String(expand));
          rowToggle.textContent = expand ? "Hide matches" : `Matches (${rowToggle.dataset.matchCount || 0})`;
        }
      });
      const allExpanded = detailRows.length > 0 && detailRows.every((row) => !row.hidden);
      toggle.setAttribute("aria-expanded", String(allExpanded));
      toggle.textContent = allExpanded ? "Collapse match histories" : "Expand match histories";
    });
    header.querySelector(".md3-card-header-actions").append(toggle);
    section.append(header, tableHost);
    renderGroupPlayTable();
    let groupPlayRenderPending = false;
    const groupPlayObserver = new PageMutationObserver(() => {
      if (groupPlayRenderPending) return;
      groupPlayRenderPending = true;
      pageFrame(() => {
        groupPlayRenderPending = false;
        if (!tableHost.isConnected) {
          groupPlayObserver.disconnect();
          return;
        }
        renderGroupPlayTable();
        toggle.setAttribute("aria-expanded", "false");
        toggle.textContent = "Expand match histories";
      });
    });
    const groupDetailsSource = groupPlaySource.querySelector(".group-details-class-id");
    if (groupDetailsSource) groupPlayObserver.observe(groupDetailsSource, { subtree: true, childList: true, characterData: true });
    main.append(prepareEventCard(section));
  }
  main.append(...buildEventBracketSections(source).map(prepareEventCard));
  appendEventInformation(source, side);
  for (const section of side.children) prepareEventCard(section);
  content.append(main);
  if (side.childElementCount) content.append(side);
  yield;
  const placements = source.querySelector(".placements-holder .placements");
  if (placements) {
    const section = createCard({ tag: "section", className: "md3ed-card", label: void 0 });
    section.append(createElement("h2", "md3ed-card-title", "Prize distribution"));
    const rows = createMaterialList({ className: "md3ed-placements", label: "Prize distribution" });
    Array.from(placements.querySelectorAll(":scope > .col:not(.no-height)")).forEach((item) => {
      const teamLink = item.querySelector('a[href*="/team/"]');
      const teamName = teamLink?.textContent.replace(/\s+/g, " ").trim() || teamLink?.querySelector("img")?.alt || "";
      const placement = item.querySelector(".placement") || item;
      const rankNode = Array.from(placement.children).find(
        (child) => !child.matches(".team, .team-logo, .prize") && child.textContent.trim()
      );
      const rank = rankNode?.textContent.replace(/\s+/g, " ").trim() || sourceText(item, [".place", ".rank", ".placement-rank"]) || item.textContent.match(/\b(?:\d+(?:st|nd|rd|th)|\d+-\d+(?:st|nd|rd|th)?)\b/)?.[0] || "";
      const prizeNodes = Array.from(item.querySelectorAll(".placement > .prize, .prize-money, .placement-prize"));
      const prizeNode = prizeNodes.find(
        (node) => !node.classList.contains("club-share") && !node.classList.contains("spot-prizes") && node.textContent.trim()
      );
      const reward = prizeNode?.textContent.replace(/\s+/g, " ").trim() || "";
      const clubShare = prizeNodes.find((node) => node.classList.contains("club-share"))?.textContent.replace(/^\s*\+?\s*Club share\s*:?\s*/i, "").replace(/\s+/g, " ").trim() || "";
      const spot = prizeNodes.find((node) => node.classList.contains("spot-prizes"))?.textContent.replace(/\s+/g, " ").trim() || "";
      const team = createElement("span", "md3ed-placement-team");
      const flag = sourceImage(item, ".flag", 28);
      if (teamName && flag) appendDataImage(team, flag, "md3ed-flag", "");
      team.append(createElement("span", "", teamName || "TBD"));
      const rewardContent = createElement("span", "md3ed-placement-reward");
      rewardContent.append(createElement("strong", "md3ed-placement-prize", reward || spot || "—"));
      if (clubShare) rewardContent.append(createElement("span", "md3ed-placement-club-share", `Club share ${clubShare}`));
      if (reward && spot && reward !== spot) rewardContent.append(createElement("span", "md3ed-placement-spot", spot));
      const row = createMaterialListItem({
        className: "md3ed-placement",
        href: teamLink?.getAttribute("href"),
        start: createElement("span", "md3ed-placement-rank", rank || "—"),
        headline: team,
        end: rewardContent,
      });
      const amount = /[\p{Sc}]/u.test(reward) ? Number.parseFloat(reward.replace(/[^\d.]/g, "")) : 0;
      row.dataset.prize = String(Number.isFinite(amount) ? amount : 0);
      rows.append(row);
    });
    if (rows.childElementCount) {
      const maxPrize = Math.max(1, ...Array.from(rows.children, (row) => Number(row.dataset.prize)));
      rows.querySelectorAll(".md3ed-placement").forEach((row) => row.style.setProperty("--md3ed-prize-width", `${Number(row.dataset.prize) / maxPrize * 100}%`));
      section.append(rows);
      main.append(prepareEventCard(section));
    }
  }
  const attending = source.querySelector(".teams-attending.grid");
  if (attending) {
    const section = createCard({ tag: "section", className: "md3ed-card", label: void 0 });
    const titleRow = createCardHeader({ title: "Teams attending" });
    titleRow.classList.add("md3ed-card-header");
    titleRow.querySelector("h2").classList.add("md3ed-card-title");
    const teamGrid = createElement("div", "md3ed-team-grid");
    teamGrid.id = "hltv-md3-event-lineups";
    const lineups = [];
    const preferDarkLogos = isDark();
    Array.from(attending.querySelectorAll(":scope > .team-box")).forEach((item) => {
      const teamLink = item.querySelector('a[href*="/team/"]');
      if (!teamLink) return;
      const card = createCard({ tag: "article", className: "md3ed-team-card", label: void 0 });
      const teamCardLink = dataAnchor(teamLink.getAttribute("href"), "md3ed-team-link");
      const logoSelector = preferDarkLogos ? ".logo-box .logo.night-only" : ".logo-box .logo.day-only";
      const logoNode = item.querySelector(logoSelector) || item.querySelector(".logo-box .logo, .lineup-box .logo");
      const logo = sourceImage(logoNode, null, 64);
      if (logo) appendDataImage(teamCardLink, logo, "md3ed-attending-logo", "");
      teamCardLink.append(createElement("strong", "md3ed-attending-name", sourceText(teamLink, [".text-ellipsis", ".text"]) || teamLink.textContent.trim()));
      const rankParts = [["HLTV", ".event-world-rank"], ["VRS", ".event-vrs-rank"]].map(([label, selector]) => {
        const rank = sourceText(item, [selector]);
        return rank ? `${label} ${rank}` : "";
      }).filter(Boolean);
      const ranking = rankParts.join(" · ") || sourceText(item, [".ranking", ".team-ranking", ".vrs-ranking"]) || (item.textContent.match(/#\d+[^\n]*/)?.[0] || "");
      if (ranking) teamCardLink.append(createElement("span", "md3ed-attending-rank", ranking));
      card.append(teamCardLink);
      const entrySource = item.querySelector(".event-text");
      const entryLink = entrySource?.querySelector("a[href]");
      if (entrySource?.textContent.trim()) {
        card.append(entryLink ? dataAnchor(entryLink.getAttribute("href"), "md3ed-team-entry", entrySource.textContent.trim()) : createElement("span", "md3ed-team-entry", entrySource.textContent.trim()));
      }
      const lineupSource = item.querySelector(".lineup-box");
      const playerRows = lineupSource ? Array.from(lineupSource.querySelectorAll(".player")) : [];
      const coachRows = Array.from(item.querySelectorAll(".coach-text .player"));
      if (playerRows.length || coachRows.length) lineups.push(() => {
        const lineup = createElement("div", "md3ed-lineup");
        playerRows.concat(coachRows).forEach((playerSource, index) => {
          const playerLink = playerSource.querySelector("a[href]");
          if (!playerLink) return;
          const row = createElement("div", `md3ed-lineup-player${index >= playerRows.length ? " is-coach" : ""}`);
          const flag = sourceImage(playerSource, "img.flag", 32);
          if (flag) appendPlayerFlag(row, flag, "md3ed-lineup-flag");
          const player = dataAnchor(playerLink.getAttribute("href"), "md3ed-lineup-link", playerLink.textContent.replace(/\s+/g, " ").trim());
          row.append(player);
          if (index >= playerRows.length) row.append(createElement("span", "md3ed-lineup-role", "Coach"));
          lineup.append(row);
        });
        if (lineup.childElementCount) card.append(lineup);
      });
      teamGrid.append(card);
    });
    if (teamGrid.childElementCount) {
      if (lineups.length) {
        const toggle = createPillAction({ label: "Show lineups", className: "md3ed-card-action md3ed-lineup-toggle", primary: false, compact: true });
        toggle.type = "button";
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-controls", teamGrid.id);
        toggle.addEventListener("click", () => {
          const expanded = (toggle.getAttribute("aria-expanded") ?? toggle.ariaExpanded) !== "true";
          toggle.setAttribute("aria-expanded", String(expanded));
          toggle.textContent = expanded ? "Hide lineups" : "Show lineups";
          if (expanded) for (const build of lineups.splice(0)) build();
          teamGrid.querySelectorAll(".md3ed-lineup").forEach((lineup) => {
            lineup.hidden = !expanded;
          });
        });
        titleRow.querySelector(".md3-card-header-actions").append(toggle);
      }
      section.prepend(titleRow);
      section.append(teamGrid);
      main.append(prepareEventCard(section));
    }
  }
  const gallerySource = source.querySelector(".galleries-padding .galleries");
  if (gallerySource) {
    const section = createCard({ tag: "section", className: "md3ed-card", label: void 0 });
    section.append(createElement("h2", "md3ed-card-title", "Event galleries"));
    const grid = createElement("div", "md3ed-gallery-grid");
    Array.from(gallerySource.querySelectorAll("a[href]")).forEach((item) => {
      const card = dataAnchor(item.getAttribute("href"), "md3ed-gallery-card");
      const image = sourceImage(item, "img", 360);
      if (image) appendDataImage(card, image, "md3ed-gallery-image", image.alt || "");
      card.append(createElement("span", "md3ed-gallery-name", item.textContent.replace(/\s+/g, " ").trim() || image?.alt || "Gallery"));
      grid.append(card);
    });
    if (grid.childElementCount) {
      section.append(grid);
      main.append(prepareEventCard(section));
    }
  }
  const newsSource = source.querySelector(".col-6 .news");
  if (newsSource) {
    const section = createCard({ tag: "section", className: "md3ed-card", label: void 0 });
    const header = createElement("header", "md3ed-card-header");
    header.append(createElement("h2", "md3ed-card-title", "Event news"));
    const archiveLink = Array.from(source.querySelectorAll("a[href]")).find((item) => {
      try {
        return new URL(item.getAttribute("href"), location.href).pathname.startsWith("/news/archive");
      } catch (_) {
        return false;
      }
    });
    header.append(createActionLink(archiveLink?.getAttribute("href") || "/news/archive", "md3ed-card-action", archiveLink?.textContent.replace(/\s+/g, " ").trim() || "More news", { primary: false, compact: true }));
    section.append(header);
    const list = createMaterialList({ className: "md3ed-news-list", label: "Event news" });
    const stories = Array.from(newsSource.querySelectorAll('a[href^="/news/"]')).filter((item) => {
      try {
        return !new URL(item.getAttribute("href"), location.href).pathname.startsWith("/news/archive");
      } catch (_) {
        return false;
      }
    });
    stories.forEach((item) => {
      const image = sourceImage(item, "img:not(.flag):not([src*='/flags/'])", 96);
      const headline = createElement("span", "md3ed-news-title", sourceText(item, [".text-ellipsis"]) || item.textContent.trim() || image?.alt || "News");
      const card = createMaterialListItem({ className: "md3ed-news-row", href: item.getAttribute("href"), headline });
      const thumbnail = appendDataImage(card, image, "md3ed-news-image", "");
      if (thumbnail) thumbnail.slot = "start";
      list.append(card);
    });
    if (list.childElementCount) {
      section.append(list);
      main.append(prepareEventCard(section));
    }
  }
  yield;
  const stakes = buildEventInviteStakes(source.querySelector(".event-two-col .vrs-event-stakes"));
  if (stakes) content.after(prepareEventCard(stakes));
}

function prepareEventCard(card) {
  const title = card.querySelector(":scope > h2");
  if (title) {
    const cardHeader = createCardHeader({ title: title.textContent });
    cardHeader.classList.add("md3ed-card-header");
    cardHeader.querySelector("h2").classList.add("md3ed-card-title");
    title.replaceWith(cardHeader);
  } else {
    const cardHeader = card.querySelector(":scope > header");
    if (cardHeader && !cardHeader.classList.contains("md3-card-header")) {
      cardHeader.classList.add("md3-card-header");
      const actions = createElement("span", "md3-card-header-actions");
      Array.from(cardHeader.children).filter((child) => !child.matches("h2,h3")).forEach((child) => actions.append(child));
      cardHeader.append(actions);
    }
  }
  return attachExpansion(card);
}
export {
  rebuildEventDetail
};
