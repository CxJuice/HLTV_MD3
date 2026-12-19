import { placementLabel } from "../components/hltv/placement.js";
import {createListItem} from "../components/collections/list-item.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location, pageHistory } from "../core/navigation.js";
import { pageFrame } from "../core/resources.js";
import { installTop20Styles } from "../components/hltv/top20/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { createActionLink, createPillAction } from "../components/actions/button.js";
import { appendDataImage } from "../components/media/image.js";
import { extractQuotedNickname } from "../components/hltv/top20/extract-quoted-nickname.js";
import { createCard } from "../components/containment/card.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createList } from "../components/collections/list.js";
import { createTable, createTableCell } from "../components/collections/table.js";
function rebuildTop20Page() {
  const route = normalizeRoutePath(location.pathname);
  const yearRoute = route.match(/^\/players\/top20\/(\d{4})$/);
  const columns = document.querySelector(".colCon");
  const sourceColumn = columns?.querySelector(":scope > .contentCol") || document.querySelector(".contentCol");
  const source = sourceColumn?.querySelector(".top20-page");
  if (!columns || !source || document.getElementById("hltv-md3-top20-root")) return;
  installTop20Styles();
  const root = createElement("main", "md3t-root");
  root.id = "hltv-md3-top20-root";
  root.dataset.hltvMd3Route = route;
  root.setAttribute("aria-label", yearRoute ? `HLTV Top 20 ${yearRoute[1]}` : "HLTV Top 20 history");
  const sourceHeader = source.querySelector(".top20-header");
  const titleSource = sourceHeader?.querySelector(".top20-header-title-full-list, .top20-header-title");
  const embeddedYear = titleSource?.textContent.match(/\b20\d{2}\b/)?.[0] || sourceText(sourceHeader, [".top20-header-year"]);
  const year = yearRoute?.[1] || embeddedYear || "";
  const heading = createElement("header", "md3t-hero");
  const titleRow = createElement("div", "md3t-title-row");
  const titleCopy = createElement("div", "md3t-title-copy");
  titleCopy.append(
    createElement("h1", "md3t-title", "HLTV TOP 20"),
    createElement("p", "md3t-subtitle", yearRoute ? `The ${year} Player of the Year rankings` : "A history of HLTV’s annual player rankings")
  );
  titleRow.append(titleCopy);
  const actions = createElement("nav", "md3t-actions");
  actions.setAttribute("aria-label", "Top 20 links");
  const sourceLinks = Array.from(sourceHeader?.querySelectorAll("a[href]") || []);
  sourceLinks.forEach((item) => {
    const href = safeProfileHref(item.getAttribute("href"));
    if (!href) return;
    const label = item.textContent.replace(/\s+/g, " ").trim() || "Open";
    actions.append(createActionLink(href, "md3t-action", label, { primary: false, compact: false }));
  });
  const sourceVideo = sourceHeader?.querySelector("button[data-video-link]");
  const videoHref = sourceVideo?.dataset.videoLink?.trim() && safeProfileHref(sourceVideo.dataset.videoLink);
  if (videoHref) {
    const rewatch = createActionLink(videoHref, "md3t-action is-tonal", "Rewatch", { primary: false, compact: false });
    rewatch.target = "_blank";
    rewatch.rel = "noopener noreferrer";
    actions.append(rewatch);
  }
  if (yearRoute && !sourceLinks.some((item) => /\/players\/top20\/?$/.test(item.getAttribute("href") || ""))) {
    actions.prepend(createActionLink("/players/top20", "md3t-action", "Top 20 overview", { primary: false, compact: false }));
  }
  titleRow.append(actions);
  heading.append(titleRow);
  const table = source.querySelector(".top20-table-wrapper table, .multiple-appearances-table-wrapper table, table");
  const sourceRows = Array.from(table?.querySelectorAll("tbody tr") || []);
  const topThree = Array.from(sourceHeader?.querySelectorAll("img.top20-award-card-bodyshot") || []).slice(0, 3);
  if (topThree.length) {
    const podium = createElement("div", "md3t-podium");
    podium.setAttribute("aria-label", year ? `${year} top three players` : "Current top three players");
    topThree.forEach((sourceImageNode, index) => {
      const alt = sourceImageNode.alt || `Player ${index + 1}`;
      const matchingRow = sourceRows.find((row) => Array.from(row.querySelectorAll("img")).some((image) => image.alt === alt));
      const matchingLink = matchingRow?.querySelector("a[href]");
      const href = matchingLink && safeProfileHref(matchingLink.getAttribute("href"));
      const card = createElement(href ? "a" : "article", "md3t-podium-card");
      if (href) card.href = href;
      const rank = createElement("span", "md3t-podium-rank");
      rank.append(placementLabel(index + 1));
      const portrait = createElement("span", "md3t-podium-art");
      const data = sourceImage(sourceImageNode, null, 180);
      if (data) appendDataImage(portrait, data, "md3t-podium-photo", alt);
      const copy = createElement("span", "md3t-podium-copy");
      copy.append(createElement("strong", "md3t-podium-name", extractQuotedNickname(alt)), createElement("span", "md3t-podium-full-name", alt));
      card.append(rank, portrait, copy);
      podium.append(card);
    });
    if (podium.childElementCount) heading.append(podium);
  }
  root.append(heading);
  if (yearRoute) {
    const rankingSection = createCard({ tag: "section", className: "md3t-card md3t-year-ranking", label: void 0 });
    rankingSection.append(createElement("h2", "md3t-section-title", `${year} rankings`));
    const rankingList = createElement("div", "md3t-year-list");
    rankingList.setAttribute("role", "list");
    sourceRows.forEach((row, index) => {
      const cells = Array.from(row.children);
      const playerCell = cells[0];
      const playerSource = playerCell?.querySelector("a[href]");
      const playerImage = sourceImage(playerCell, "img:not(.flag)", 72);
      const playerHref = playerSource && safeProfileHref(playerSource.getAttribute("href"));
      const card = createElement("article", "md3t-year-row");
      card.setAttribute("role", "listitem");
      const rankText = cells[2]?.textContent.replace(/\s+/g, " ").trim() || `#${index + 1}`;
      const rank = createElement("span", "md3t-year-rank");
      rank.append(placementLabel(rankText));
      card.append(rank);
      const identity = playerHref ? dataAnchor(playerHref, "md3t-player-identity") : createElement("span", "md3t-player-identity");
      if (playerImage) appendDataImage(identity, playerImage, "md3t-player-photo", "");
      const names = createElement("span", "md3t-player-copy");
      const nickname = sourceText(playerSource, [".top20-year-playernick"]) || playerSource?.textContent.replace(/\s+/g, " ").trim() || playerImage?.alt || "Player";
      const realName = sourceText(playerSource, [".top20-year-playername"]);
      names.append(createElement("strong", "md3t-player-nickname", nickname));
      if (realName) names.append(createElement("span", "md3t-player-real-name", realName));
      identity.append(names);
      card.append(identity);
      const teamGroup = createElement("span", "md3t-team-group");
      Array.from(cells[1]?.querySelectorAll("a[href]") || []).forEach((teamSource) => {
        const teamHref = safeProfileHref(teamSource.getAttribute("href"));
        if (!teamHref) return;
        const teamName = teamSource.querySelector("img[alt]")?.alt || teamSource.title || teamSource.textContent.trim() || "Team";
        const team = dataAnchor(teamHref, "md3t-team-link");
        appendDataImage(team, sourceImage(teamSource, "img", 32), "md3t-team-logo", "");
        team.append(teamName);
        teamGroup.append(team);
      });
      if (teamGroup.childElementCount) card.append(teamGroup);
      rankingList.append(card);
    });
    rankingSection.append(rankingList);
    root.append(rankingSection);
  } else {
    const sourceAppearance = source.querySelector(".multiple-appearances-section");
    const summarySources = Array.from(sourceAppearance?.querySelectorAll(".most-top-x-wrapper") || []);
    if (summarySources.length) {
      const summarySection = createElement("section", "md3t-summary-section");
      summarySection.append(createElement("h2", "md3t-section-title", "Records and appearances"));
      const summaryGrid = createElement("div", "md3t-summary-grid");
      summarySources.forEach((summarySource) => {
        const title = sourceText(summarySource, ["h3", ".most-top-x-title"]) || "Top appearances";
        const card = createCard({ tag: "article", className: "md3t-card md3t-summary-card", label: void 0 });
        card.append(createElement("h3", "md3t-summary-title", title));
        const list = createList({ tag: "ol", className: "md3t-summary-list" });
        Array.from(summarySource.querySelectorAll(".most-top-x-row")).forEach((row, index) => {
          const linkSource = row.querySelector("a[href]");
          const href = safeProfileHref(linkSource?.getAttribute("href"));
          const label = linkSource?.textContent.replace(/\s+/g, " ").trim();
          if (!label) return;
          const item = createListItem({className:"md3t-summary-row",label:undefined});
          const rank = createElement("span", "md3t-summary-rank");
          rank.append(placementLabel(index + 1));
          item.append(rank);
          item.append(href ? dataAnchor(href, "md3t-summary-player", label) : createElement("span", "md3t-summary-player", label));
          const value = sourceText(row, [".most-top-x-value", ".top-x-value"]);
          if (value) item.append(createElement("strong", "md3t-summary-value", value));
          list.append(item);
        });
        if (list.childElementCount) card.append(list);
        summaryGrid.append(card);
      });
      if (summaryGrid.childElementCount) {
        summarySection.append(summaryGrid);
        root.append(summarySection);
      }
    }
    if (sourceRows.length) {
      const tableCard = createCard({ tag: "section", className: "md3t-card md3t-appearances-card", label: void 0 });
      const heading = createElement("h2", "md3t-section-title");
      const title = sourceText(sourceAppearance, [".multiple-appearances-section-title"]) || "All-time Top 20 appearances";
      const permalink = dataAnchor("#all-players", "md3t-appearance-name", title);
      const scrollToTable = () => tableCard.scrollIntoView({ block: "start" });
      permalink.addEventListener("click", (event) => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        pageHistory.replaceState(history.state, "", "#all-players");
        scrollToTable();
      });
      if (location.hash === "#all-players") pageFrame(scrollToTable);
      heading.append(permalink);
      tableCard.append(heading);
      const scroll = createElement("div", "md3t-table-scroll");
      scroll.tabIndex = 0;
      scroll.setAttribute("role", "region");
      scroll.setAttribute("aria-label", "All-time Top 20 appearances table. Scroll horizontally to view every column.");
      const rebuiltTable = createTable({ className: "md3t-appearance-table" });
      const sourceHead = table.querySelector("thead");
      const head = createElement("thead");
      const headRow = createElement("tr");
      for (const cell of sourceHead?.querySelectorAll("th") || []) {
        const header = createTableCell({ tag: "th", scope: "col" });
        header.append(placementLabel(cell.textContent.replace(/\s+/g, " ").trim()));
        headRow.append(header);
      }
      if (headRow.childElementCount) head.append(headRow);
      const body = createElement("tbody");
      const createRow = (rowSource) => {
        const cells = Array.from(rowSource.children);
        const row = createElement("tr");
        const playerCell = createTableCell({ tag: "th", className: "md3t-appearance-player", label: void 0 });
        playerCell.scope = "row";
        const avatar = sourceImage(cells[0], "img", 42);
        if (avatar) appendDataImage(playerCell, avatar, "md3t-appearance-photo", "");
        const playerLinkSource = cells[0]?.querySelector("a[href]");
        const playerName = sourceText(playerLinkSource, [".text-ellipsis"]) || playerLinkSource?.textContent.replace(/\s+/g, " ").trim() || avatar?.alt || "Player";
        const playerHref = safeProfileHref(playerLinkSource?.getAttribute("href"));
        playerCell.append(playerHref ? dataAnchor(playerHref, "md3t-appearance-name", playerName) : createElement("span", "md3t-appearance-name", playerName));
        row.append(playerCell);
        cells.slice(1).forEach((cell, index) => {
          const value = cell.textContent.replace(/\s+/g, " ").trim();
          const dataCell = createTableCell({ tag: "td", className: index === cells.length - 2 ? "is-total" : "", label: value });
          row.append(dataCell);
        });
        return row;
      };
      const initialCount = Math.min(20, sourceRows.length);
      sourceRows.slice(0, initialCount).forEach((rowSource) => body.append(createRow(rowSource)));
      rebuiltTable.append(head, body);
      scroll.append(rebuiltTable);
      tableCard.append(scroll);
      if (sourceRows.length > initialCount) {
        let expanded = false;
        const showMore = createPillAction({ label: `Show all ${sourceRows.length} players`, className: "md3t-show-more", primary: false, compact: false });
        showMore.type = "button";
        showMore.setAttribute("aria-expanded", "false");
        showMore.addEventListener("click", () => {
          expanded = !expanded;
          body.replaceChildren();
          sourceRows.slice(0, expanded ? sourceRows.length : initialCount).forEach((rowSource) => body.append(createRow(rowSource)));
          showMore.textContent = expanded ? "Show the first 20" : `Show all ${sourceRows.length} players`;
          showMore.setAttribute("aria-expanded", String(expanded));
        });
        tableCard.append(showMore);
      }
      root.append(tableCard);
    }
    const winners = Array.from(source.querySelectorAll(".top20-award-card"));
    if (winners.length) {
      const winnersSection = createElement("section", "md3t-winners-section");
      winnersSection.append(createElement("h2", "md3t-section-title", "Previous winners"));
      const winnersGrid = createElement("div", "md3t-winners-grid");
      winners.forEach((winnerSource) => {
        const winner = createCard({ tag: "article", className: "md3t-card md3t-winner-card", label: void 0 });
        const winnerYear = sourceText(winnerSource, [".top20-award-card-year"]) || "Previous year";
        winner.append(createElement("h3", "md3t-winner-year", winnerYear));
        const winnerActions = createElement("div", "md3t-winner-actions");
        Array.from(winnerSource.querySelectorAll(".top20-award-links a[href]")).forEach((linkSource) => {
          const href = safeProfileHref(linkSource.getAttribute("href"));
          if (href) winnerActions.append(createActionLink(href, "md3t-text-action", linkSource.textContent.replace(/\s+/g, " ").trim(), { primary: false, compact: true }));
        });
        const winnerVideo = winnerSource.querySelector("button[data-video-link]")?.getAttribute("data-video-link");
        const winnerVideoHref = winnerVideo?.trim() && safeProfileHref(winnerVideo);
        if (winnerVideoHref) {
          const rewatch = createActionLink(winnerVideoHref, "md3t-text-action", "Rewatch", { primary: false, compact: true });
          rewatch.target = "_blank";
          rewatch.rel = "noopener noreferrer";
          winnerActions.append(rewatch);
        }
        if (winnerActions.childElementCount) winner.append(winnerActions);
        const portraits = createElement("div", "md3t-winner-portraits");
        Array.from(winnerSource.querySelectorAll(".top20-award-card-bodyshot")).slice(0, 3).forEach((sourcePortrait) => {
          const data = sourceImage(sourcePortrait, null, 96);
          if (!data) return;
          const place = createElement("span", "md3t-winner-place");
          appendDataImage(place, data, "md3t-winner-photo", data.alt);
          place.append(placementLabel(portraits.childElementCount + 1));
          portraits.append(place);
        });
        if (portraits.childElementCount) winner.append(portraits);
        winnersGrid.append(winner);
      });
      if (winnersGrid.childElementCount) {
        winnersSection.append(winnersGrid);
        root.append(winnersSection);
      }
    }
    const information = Array.from(source.querySelectorAll(":scope > .side-by-side"));
    if (information.length) {
      const infoSection = createElement("section", "md3t-info-section");
      infoSection.append(createElement("h2", "md3t-section-title", "About the award"));
      const infoGrid = createElement("div", "md3t-info-grid");
      information.forEach((infoSource) => {
        const title = sourceText(infoSource, ["h2", "h3", ".standard-headline"]);
        const paragraphs = Array.from(infoSource.querySelectorAll("p")).map((paragraph) => paragraph.textContent.replace(/\s+/g, " ").trim()).filter(Boolean);
        const description = paragraphs.join(" ") || infoSource.textContent.replace(title, "").replace(/\s+/g, " ").trim();
        if (!title || !description) return;
        const card = createCard({ tag: "article", className: "md3t-card md3t-info-card", label: void 0 });
        card.append(createElement("h3", "md3t-info-title", title), createElement("p", "md3t-info-copy", description));
        infoGrid.append(card);
      });
      if (infoGrid.childElementCount) {
        infoSection.append(infoGrid);
        root.append(infoSection);
      }
    }
  }
  columns.classList.add("md3t-mounted");
  columns.append(root);
}
export {
  rebuildTop20Page
};
