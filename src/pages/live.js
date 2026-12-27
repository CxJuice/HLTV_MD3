import { rememberFocus } from "../components/state/refresh-focus.js";
import { createStatus } from "../components/communication/status.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { createElement } from "../components/foundation/element.js";

import { dataAnchor } from "../components/navigation/link.js";
import { createCard } from "../components/containment/card.js";
import { createPillAction } from "../components/actions/button.js";
import { installLiveStyles } from "../components/hltv/live/styles.js";
import { sourceImage, sourceText } from "../data/source.js";
import { appendDataImage } from "../components/media/image.js";
import { createTable, createTableCell } from "../components/collections/table.js";
import { pageFrame, PageMutationObserver } from "../core/resources.js";
function rebuildLivePage() {
  const columns = document.querySelector(".colCon");
  const content = columns?.querySelector(":scope > .contentCol");
  const live = content?.querySelector(":scope > .live");
  const application = live?.querySelector("#LiveApplication");
  const grid = application?.querySelector(".grid-container");
  if (!columns || !content || !live || !application || !grid || grid.querySelector("#hltv-md3-live-root")) return;
  const sourceTopbar = grid.querySelector(":scope > .topbar");
  const sourceStream = grid.querySelector(":scope > .stream-container");
  const sourceMatches = grid.querySelector(":scope > .matches-container");
  const sourceStats = grid.querySelector(":scope > .stats-container");
  const sourceSponsor = grid.querySelector(":scope > .sponsor-container");
  const sourceOverlay = grid.querySelector(":scope > .overlayBlocker");
  const sourcePlaceholder = grid.querySelector(":scope > .placeholder");
  if (!sourceStream || !sourceMatches || !sourceStats) return;
  const sourceFullscreen = sourceTopbar?.querySelector(".fullscreen-button");
  const sourceTheater = sourceTopbar?.querySelector("a[href]");
  let sourceChat = sourceMatches.querySelector(".live-twitch-chat");
  const sourceScroll = sourceMatches.querySelector(".scroll-container");
  const sourceSubnav = sourceMatches.querySelector(".live-subnav");
  const root = createElement("main", "md3l-root");
  root.id = "hltv-md3-live-root";
  root.setAttribute("aria-label", "Live Counter-Strike matches and streams");
  const header = createElement("header", "md3l-header");
  const heading = createElement("div", "md3l-heading");
  heading.append(createElement("h1", "md3l-title", "Live Counter-Strike"));
  heading.append(createElement("p", "md3l-description", "Follow live matches, streams, and player stats."));
  header.append(heading);
  const actions = createElement("div", "md3l-actions");
  if (sourceFullscreen) {
    const fullscreen = createNativeButton({ className: "md3l-control", label: void 0 });
    fullscreen.type = "button";
    fullscreen.setAttribute("aria-label", "Fullscreen");
    fullscreen.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h6v2H6v4H4zm10 0h6v6h-2V6h-4zM4 14h2v4h4v2H4zm14 0h2v6h-6v-2h4z"/></svg>';
    fullscreen.append(createElement("span", "", "Fullscreen"));
    fullscreen.addEventListener("click", () => sourceFullscreen.click());
    actions.append(fullscreen);
  }
  if (sourceTheater?.getAttribute("href")) {
    const theater = dataAnchor(sourceTheater.getAttribute("href"), "md3l-control", "Theater");
    theater.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v14H4zm2 2v10h12V7z"/></svg><span>Theater</span>';
    actions.append(theater);
  }
  header.append(actions);
  const dashboard = createElement("div", "md3l-dashboard");
  const main = createElement("div", "md3l-main");
  const streamCard = createCard({ tag: "section", className: "md3l-card md3l-stream-card", label: void 0 });
  streamCard.setAttribute("aria-label", "Live stream player");
  streamCard.append(createElement("h2", "md3l-card-title", "Live stream"));
  sourceStream.classList.add("md3l-player-host");
  streamCard.append(sourceStream);
  const scoreboardCard = createCard({ tag: "section", className: "md3l-card md3l-stats-card", label: void 0 });
  scoreboardCard.append(createElement("h2", "md3l-card-title", "Match scoreboard"));
  const scoreboardView = createElement("div", "md3l-scoreboard");
  scoreboardCard.append(scoreboardView);
  main.append(streamCard);
  main.append(scoreboardCard);
  const aside = createElement("aside", "md3l-aside");
  const matchesCard = createCard({ tag: "section", className: "md3l-card md3l-matches-card", label: void 0 });
  matchesCard.append(createElement("h2", "md3l-card-title", "Live matches"));
  const matchesToolbar = createElement("div", "md3l-match-toolbar");
  const matchCount = createElement("span", "md3l-match-count");
  const chatButton = createPillAction({ label: "Live chat", className: "md3l-text-control", primary: false, compact: false });
  chatButton.type = "button";
  chatButton.setAttribute("aria-controls", "hltv-md3-live-chat");
  const matchList = createElement("div", "md3l-match-list");
  const matchViewport = createElement("div", "md3l-match-viewport");
  matchViewport.append(matchList);
  const chatPanel = createElement("div", "md3l-chat-panel");
  chatPanel.id = "hltv-md3-live-chat";
  chatPanel.hidden = true;
  const chatReady = () => Boolean(sourceChat?.querySelector("iframe[src],video,textarea,[role=log]") || sourceChat?.textContent.trim());
  function setChat(open) {
    const show = open && chatReady();
    chatPanel.hidden = !show;
    matchViewport.hidden = show;
    chatButton.ariaExpanded = String(show);
    chatButton.disabled = !chatReady();
    sourceChat?.classList.toggle("hidden", !show);
  }
  function syncChat() {
    const incoming = sourceMatches.querySelector(".live-twitch-chat");
    if (incoming && incoming !== sourceChat) {
      sourceChat = incoming;
      chatPanel.replaceChildren(sourceChat);
    }
    setChat(!chatPanel.hidden);
  }
  const initialChatActive = Boolean(sourceChat && !sourceChat.classList.contains("hidden")) || Boolean(sourceSubnav?.querySelector(".live-subnav-twitch.active"));
  if (sourceChat) chatPanel.append(sourceChat);
  setChat(initialChatActive);
  chatButton.addEventListener("click", () => setChat(chatPanel.hidden));
  const chatObserver = new PageMutationObserver(syncChat);
  chatObserver.observe(chatPanel, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  matchesToolbar.append(matchCount, chatButton);
  matchesCard.append(matchesToolbar, matchViewport, chatPanel);
  aside.append(matchesCard);
  dashboard.append(main, aside);
  root.append(header, dashboard);
  const engine = createElement("div", "md3l-engine-source");
  engine.hidden = true;
  engine.setAttribute("aria-hidden", "true");
  const sourceNodes = [sourceTopbar, sourceMatches, sourceStats, sourceSponsor, sourceOverlay, sourcePlaceholder].filter(Boolean);
  sourceNodes.forEach((node) => engine.append(node));
  Array.from(grid.children).filter((node) => !sourceNodes.includes(node) && node !== sourceStream).forEach((node) => engine.append(node));
  grid.classList.add("md3l-grid-host");
  grid.replaceChildren(engine, root);
  installLiveStyles();
  columns.classList.add("md3live-mounted");
  const extractText = (node) => node?.textContent?.replace(/\s+/g, " ").trim() || "";
  // Logos and round icons can fail independently of the score feed.
  root.addEventListener("error", event => {
    const image = event.target;
    if (image.matches?.(".md3l-team-logo,.md3l-event-logo")) image.hidden = true;
    if (image.matches?.(".md3l-round-icon")) {
      const marker = createElement("span", "md3l-round-fallback", "–");
      marker.title = image.title;
      image.replaceWith(marker);
    }
  }, true);
  const makeLogo = (parent, source, selector, className) => {
    const image = sourceImage(source, selector, 40);
    if (image) appendDataImage(parent, image, className, "");
  };
  let previousMatchesSignature = "";
  let previousScoreboardSignature = "";
  const matchesSignature = () => [
    sourceScroll?.textContent || "",
    Array.from(sourceScroll?.querySelectorAll('.event-headline,.event-headline + *,.match,.team-box,.scores.result,.scores.score,[id^="matches:"]') || []).map((node) => [node.className, node.getAttribute("data-livescore-map") || "", node.getAttribute("aria-hidden") || "", node.hidden, node.style?.display || ""].join(":")).join("|"),
    Array.from(sourceScroll?.querySelectorAll("img") || []).map((image) => image.getAttribute("src") || image.getAttribute("data-src") || "").join("|")
  ].join("\0");
  const scoreboardSignature = () => [
    sourceStats.textContent || "",
    Array.from(sourceStats.querySelectorAll("img")).map((image) => image.getAttribute("src") || image.getAttribute("data-src") || "").join("|")
  ].join("\0");
  const renderLiveMatches = () => {
    const signature = matchesSignature();
    if (signature === previousMatchesSignature) return;
    previousMatchesSignature = signature;
    const scrollTop = matchViewport.scrollTop;
    const groups = sourceScroll ? Array.from(sourceScroll.children).filter((group) => group.querySelector(":scope > .event-headline")) : [];
    const fragment = document.createDocumentFragment();
    let totalMatches = 0;
    groups.forEach((group) => {
      const sourceHeadline = group.querySelector(":scope > .event-headline");
      const sourceGroupMatches = sourceHeadline?.nextElementSibling;
      const eventName = sourceText(sourceHeadline, [".name"]) || "Live event";
      const eventCard = createElement("section", "md3l-event-group");
      const eventToggle = createNativeButton({ className: "md3l-event-toggle", label: void 0 });
      eventToggle.dataset.focusKey = eventName;
      eventToggle.type = "button";
      const groupExpanded = Boolean(sourceGroupMatches && !sourceGroupMatches.classList.contains("hidden") && !sourceGroupMatches.hasAttribute("hidden") && sourceGroupMatches.getAttribute("aria-hidden") !== "true" && sourceGroupMatches.style.display !== "none");
      eventToggle.setAttribute("aria-expanded", String(groupExpanded));
      makeLogo(eventToggle, sourceHeadline, ".logo", "md3l-event-logo");
      eventToggle.append(createElement("span", "md3l-event-name", eventName));
      eventToggle.append(createElement("span", "md3l-event-chevron", "⌄"));
      eventToggle.addEventListener("click", () => sourceHeadline.click());
      eventCard.append(eventToggle);
      if (!groupExpanded) {
        totalMatches += group.querySelectorAll(".match[data-livescore-match]").length;
        fragment.append(eventCard);
        return;
      }
      const rows = Array.from(group.querySelectorAll(".match[data-livescore-match]"));
      rows.forEach((sourceMatch) => {
        const sourceTeams = Array.from(sourceMatch.querySelectorAll("tr.team-box")).slice(0, 2);
        if (sourceTeams.length < 2) return;
        const teamData = sourceTeams.map((row) => {
          const nameNode = row.querySelector(".team-name .text-ellipsis");
          const directText = Array.from(nameNode?.childNodes || []).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join(" ").replace(/\s+/g, " ").trim();
          const result = row.querySelector(".scores.result");
          return {
            row,
            name: directText || extractText(nameNode) || "Team",
            image: sourceImage(row, ".team-name img", 36),
            result: extractText(result) || "—",
            resultState: result?.className || "",
            maps: Array.from(row.querySelectorAll(".scores.score[data-livescore-map]")).map((score) => ({
              map: score.getAttribute("data-livescore-map") || "",
              value: extractText(score) || "—"
            }))
          };
        });
        const card = createElement("article", "md3l-match");
        if (sourceMatch.classList.contains("active") || sourceMatch.classList.contains("selected")) card.classList.add("is-active");
        const select = createNativeButton({ className: "md3l-match-select", label: void 0 });
        select.dataset.focusKey = sourceMatch.dataset.livescoreMatch;
        select.type = "button";
        select.setAttribute("aria-label", teamData[0].name + " versus " + teamData[1].name);
        select.setAttribute("aria-pressed", String(sourceMatch.classList.contains("active") || sourceMatch.classList.contains("selected")));
        teamData.forEach((team) => {
          const line = createElement("span", "md3l-team-line");
          if (team.image) appendDataImage(line, team.image, "md3l-team-logo", "");
          line.append(createElement("span", "md3l-team-name", team.name));
          const result = createElement("span", "md3l-team-result", team.result);
          if (/leading/.test(team.resultState)) result.dataset.leading = "true";
          line.append(result);
          select.append(line);
        });
        select.addEventListener("click", () => sourceMatch.click());
        card.append(select);
        const mapNumbers = Array.from(new Set(teamData.flatMap((team) => team.maps.map((map) => map.map)))).filter(Boolean).sort((a, b) => Number(a) - Number(b));
        if (mapNumbers.length) {
          const mapScores = createElement("div", "md3l-map-scores");
          mapNumbers.forEach((mapNumber) => {
            const left = teamData[0].maps.find((map) => map.map === mapNumber)?.value || "—";
            const right = teamData[1].maps.find((map) => map.map === mapNumber)?.value || "—";
            const score = createElement("span", "md3l-map-score");
            score.append(createElement("span", "md3l-map-label", "Map " + mapNumber));
            score.append(createElement("span", "md3l-map-value", left + " : " + right));
            mapScores.append(score);
          });
          card.append(mapScores);
        }
        const sourceStreamSelector = sourceMatch.querySelector(".live-stream-selector");
        if (sourceStreamSelector) {
          const streamButton = createNativeButton({ className: "md3l-stream-select", label: extractText(sourceStreamSelector) || "Choose stream" });
          streamButton.type = "button";
          streamButton.dataset.focusKey = "stream-" + sourceMatch.dataset.livescoreMatch;
          streamButton.setAttribute("aria-label", "Choose stream for " + teamData[0].name + " versus " + teamData[1].name);
          streamButton.addEventListener("click", () => sourceStreamSelector.click());
          card.append(streamButton);
        }
        eventCard.append(card);
        totalMatches += 1;
      });
      fragment.append(eventCard);
    });
    if (!totalMatches) {
      const empty = sourceMatches.querySelector(".no-matches, .noMatches, .empty");
      const text = extractText(empty);
      const emptyText = /no matches at the moment/i.test(text) ? "No matches are live right now." :
        text || "Live matches are unavailable.";
      fragment.append(createStatus({tag:"div",className:"md3l-empty",label:emptyText,kind:"status"}));
    }
    const restoreFocus = rememberFocus(matchList);
    matchList.replaceChildren(fragment);
    matchList.tabIndex = -1;
    restoreFocus(matchList, matchList.querySelector("button") || matchList);
    matchCount.textContent = totalMatches ? totalMatches + (totalMatches === 1 ? " match" : " matches") : "";
    matchViewport.scrollTop = scrollTop;
  };
  const renderScoreboard = () => {
    const signature = scoreboardSignature();
    if (signature === previousScoreboardSignature) return;
    previousScoreboardSignature = signature;
    const teams = Array.from(sourceStats.querySelectorAll(".team1-stats, .team2-stats"));
    const fragment = document.createDocumentFragment();
    if (!teams.length) {
      const empty = sourceStats.querySelector(".awaiting-teams");
      fragment.append(createStatus({tag:"div",className:"md3l-empty",label:extractText(empty) || "Select a match to see its scoreboard.",kind:"status"}));
      scoreboardView.replaceChildren(fragment);
      return;
    }
    const teamGrid = createElement("div", "md3l-score-teams");
    teams.forEach((sourceTeam) => {
      const teamCard = createElement("section", "md3l-team-stats");
      const title = createElement("header", "md3l-team-heading");
      const sourceLogo = sourceTeam.querySelector(".team img");
      const logo = sourceLogo ? sourceImage(sourceLogo, "img", 36) : null;
      if (logo) appendDataImage(title, logo, "md3l-team-logo", "");
      title.append(createElement("h3", "md3l-team-title", sourceText(sourceTeam, [".team .team-name"]) || "Team"));
      teamCard.append(title);
      const sourceTable = sourceTeam.querySelector(".scoreboard table");
      if (sourceTable) {
        const tableWrap = createElement("div", "md3l-table-wrap");
        const table = createTable({ className: "md3l-player-table" });
        const headRow = createElement("tr");
        const headers = Array.from(sourceTable.querySelectorAll("thead tr:last-child > th, thead tr:last-child > td"));
        headers.forEach((header2, index) => {
          headRow.append(createTableCell({ tag: "th", className: "", label: extractText(header2) || (index === 0 ? "Player" : "Stat") }));
        });
        if (headRow.childElementCount) {
          const head = createElement("thead");
          head.append(headRow);
          table.append(head);
        }
        const body = createElement("tbody");
        Array.from(sourceTable.querySelectorAll("tbody tr")).forEach((sourceRow) => {
          const row = createElement("tr");
          Array.from(sourceRow.children).forEach((cell, index) => {
            const outputCell = createElement(index === 0 ? "th" : "td", index === 0 ? "md3l-player-name" : "", extractText(cell) || "—");
            if (index === 0) outputCell.scope = "row";
            row.append(outputCell);
          });
          if (row.childElementCount) body.append(row);
        });
        if (body.childElementCount) table.append(body);
        tableWrap.append(table);
        teamCard.append(tableWrap);
      }
      const sourceHistory = sourceTeam.querySelector(".roundHistory");
      if (sourceHistory) {
        const history = createElement("div", "md3l-round-history");
        Array.from(sourceHistory.querySelectorAll(".roundHistoryLine")).forEach((sourceLine) => {
          const line = createElement("div", "md3l-round-line");
          line.setAttribute("aria-label", /SideCT/i.test(sourceLine.className) ? "Counter-terrorist rounds" : "Terrorist rounds");
          Array.from(sourceLine.querySelectorAll(".historyIcon img")).forEach((sourceIcon) => {
            const iconData = sourceImage(sourceIcon, "img", 16);
            if (!iconData) return;
            const icon = createElement("img", "md3l-round-icon");
            icon.src = iconData.src;
            icon.alt = "";
            icon.title = (sourceIcon.getAttribute("src") || "").split("/").pop()?.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ") || "Round event";
            icon.loading = "lazy";
            icon.decoding = "async";
            line.append(icon);
          });
          if (line.childElementCount) history.append(line);
        });
        if (history.childElementCount) teamCard.append(history);
      }
      teamGrid.append(teamCard);
    });
    fragment.append(teamGrid);
    scoreboardView.replaceChildren(fragment);
  };
  const syncStreamSurface = () => {
    const hasMedia = Boolean(sourceStream.querySelector("iframe,video,embed"));
    const selected = Boolean(sourceMatches.querySelector(".match.active,.match.selected"));
    const placeholders = Array.from(sourceStream.querySelectorAll(".no-stream-text,.md3l-no-stream"));
    // This observer also watches the host class. Rewriting an unchanged
    // class attribute would queue another mutation before the next paint.
    sourceStream.classList.toggle("no-stream", !hasMedia);
    if (hasMedia) {
      placeholders.forEach((node) => node.remove());
    } else {
      const current = sourceStream.querySelector(".md3l-no-stream");
      if (!current || current.dataset.matchSelected !== String(selected)) {
        current?.remove();
        const text = selected ? "No stream is available for the selected match." :
          sourceText(sourceStream, [".no-stream-text"]) || "Select a match to start watching.";
        placeholders.filter((node) => !node.classList.contains("md3l-no-stream")).forEach((node) => node.remove());
        const empty = createElement("div", "md3l-no-stream");
        empty.dataset.matchSelected = String(selected);
        empty.setAttribute("role", "status");
        empty.append(createElement("span", "md3l-no-stream-icon", "▶"));
        empty.append(createElement("span", "", text));
        sourceStream.append(empty);
      }
    }
  };
  renderLiveMatches();
  renderScoreboard();
  syncStreamSurface();
  let matchesRefreshFrame = 0;
  const scheduleMatchesRefresh = () => {
    if (matchesRefreshFrame) return;
    matchesRefreshFrame = pageFrame(() => {
      matchesRefreshFrame = 0;
      syncChat();
      renderLiveMatches();
      syncStreamSurface();
    });
  };
  let scoreboardRefreshFrame = 0;
  const scheduleScoreboardRefresh = () => {
    if (scoreboardRefreshFrame) return;
    scoreboardRefreshFrame = pageFrame(() => {
      scoreboardRefreshFrame = 0;
      renderScoreboard();
    });
  };
  const matchesObserver = new PageMutationObserver(scheduleMatchesRefresh);
  matchesObserver.observe(sourceMatches, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "style", "src", "aria-hidden", "hidden", "data-livescore-match", "data-livescore-map", "data-livescore-team"]
  });
  const scoreboardObserver = new PageMutationObserver(scheduleScoreboardRefresh);
  scoreboardObserver.observe(sourceStats, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "src"]
  });
  const streamObserver = new PageMutationObserver(syncStreamSurface);
  streamObserver.observe(sourceStream, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "src"]
  });
}
export {
  rebuildLivePage
};
