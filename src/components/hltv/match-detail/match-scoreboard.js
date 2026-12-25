import {createListItem} from "../../collections/list-item.js";
import { createMaterialSegmentedButton, createMaterialSegmentedSet } from "../../selection/segmented-button.js";
import { createFilterChip } from "../../selection/chips.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";

import { sourceImage, sourceText } from "../../../data/source.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { createList } from "../../collections/list.js";
import { pageTimeout, PageMutationObserver, PageResizeObserver, pageListen } from "../../../core/resources.js";
import { liveRatingRows, setLiveRatingCell, syncLiveRatings } from "./live-rating.js";
import { installLivePanel } from "./panel-ui.js";
import { liveMapFit } from "./live-map-fit.js";

function fitLiveMap(mount) {
  if (!PageResizeObserver) return;
  const selector = ".gamelog-2d-mini-map:is(.desktopView,.smartphoneView) .gamelog-2d-zoom-viewport, " +
    ".live-demo-minimap-frame > .gamelog-2d-mini-map:is(.desktopView,.smartphoneView)";
  let camera, layer;
  const measure = () => {
    if (!layer?.isConnected || !mount.contains(layer)) return;
    if (camera.classList.contains("gamelog-2d-mini-map")) {
      // In log mode HLTV projects world coordinates onto the entire radar width.
      // Fit the image and its points together, using the untransformed layer.
      const available = camera.clientHeight - 20;
      const height = layer.offsetHeight;
      if (available > 0 && height > 0) {
        layer.style.setProperty("--md3-log-scale", String(Math.min(1, available / height)));
      }
      return;
    }
    const fit = liveMapFit({
      width: camera.clientWidth,
      height: Number.parseFloat(camera.style.height),
      mapWidth: layer.offsetWidth,
      mapHeight: layer.offsetHeight,
      screenHeight: window.innerHeight,
      phone: !!camera.closest(".smartphoneView")
    });
    if (!fit) return;
    const surface = camera.closest(".gamelog,.live-demo-phone-map");
    if (!surface) return;
    surface.style.setProperty("--md3-map-area", fit.area + "px");
    surface.style.setProperty("--md3-map-fit", String(fit.scale));
    surface.style.setProperty("--md3-map-pan", fit.panX + "px " + fit.panY + "px");
  };
  const sizes = new PageResizeObserver(measure);
  // The live client swaps the whole minimap when changing rounds or modes.
  // Ignore updates to the feed, player markers and the camera's inline styles.
  const connect = (records) => {
    if (layer && mount.contains(layer)) return;
    if (!layer && records && !records.some(record => Array.from(record.addedNodes).some(node =>
      node.nodeType === 1 && (node.matches(".gamelog-2d-mini-map-map-container") ||
        node.querySelector(".gamelog-2d-mini-map-map-container"))))) return;
    if (layer) sizes.disconnect();
    camera = mount.querySelector(selector);
    layer = camera?.querySelector(".gamelog-2d-mini-map-map-container");
    if (!layer) return;
    sizes.observe(camera);
    sizes.observe(layer);
  };
  new PageMutationObserver(connect).observe(mount, { childList: true, subtree: true });
  pageListen(window, "resize", measure);
  connect();
}

function buildMatchScoreboard(source, updateStats) {
  const sourceBoard = source.querySelector("#scoreboardElement");
  if (!sourceBoard) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-live-scoreboard", label: void 0 });
  section.id = "hltv-md3-match-scoreboard";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", "Live scoreboard"));
  // Keep the actual host and its descendants together. The native client
  // measures .gamelog and updates the map independently of the score table.
  if (sourceBoard.closest(".scorebot") || sourceBoard.matches("[data-scorebot-id],[data-scorebot-url],[data-live-demo-script]") ||
      sourceBoard.querySelector(".scorebot,.live-demo-minimap,.live-demo-stage,.live-demo-minimap-frame")) {
    // HLTV scopes the win probability layout to .match-page. The live client
    // may render .scorebot INSIDE the board after this mount has been created.
    const mount = createElement("div", "md3md-native-scorebot match-page");
    const parent = sourceBoard.closest(".scorebot");
    const host = parent && parent !== source && source.contains(parent) ? parent : sourceBoard;
    if (host === sourceBoard && !sourceBoard.matches(".scorebot") && !sourceBoard.querySelector(".scorebot")) {
      mount.classList.add("scorebot");
    }
    header.querySelector("h2").textContent = "Live Demo & scoreboard";
    const activeMap = createElement("span", "md3md-current-map");
    const syncMap = () => {
      const name = sourceBoard.className.match(/(?:^|\s)live-map-de_([a-z0-9_]+)\b/i)?.[1];
      activeMap.textContent = name ? name[0].toUpperCase() + name.slice(1) : "";
      updateStats?.(sourceBoard);
    };
    syncMap();
    new PageMutationObserver(syncMap).observe(sourceBoard, { attributes: true, attributeFilter: ["class"] });
    header.append(activeMap);
    const original = new URL(window.location.href);
    original.searchParams.set("hltv-md3-source","1");
    original.hash = "scoreboardElement";
    const link = createElement("a", "md3md-text-link", "Open original");
    link.href = original.href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    header.append(link);
    section.dataset.md3TransientDisclosure = "true";
    mount.append(host);
    section.append(header, createElement("p", "md3md-awaiting-feed", "Waiting for live data"), mount);
    fitLiveMap(mount);
    installLivePanel(sourceBoard);
    // Keep the rating observer off the live map and kill feed. Rebind when
    // Scorebot mounts late or replaces its scoreboard between maps.
    const teamOne = sourceText(source, [".team1-gradient .teamName"]);
    const syncTable = () => {
      // The original client reads CT first. Only change the visual order.
      if (teamOne) sourceBoard.toggleAttribute("data-md3-t-first",
        sourceBoard.querySelector(".scoreboard .tTeamHeaderBg .teamName")?.textContent.trim() === teamOne);
      syncLiveRatings(sourceBoard);
    };
    let liveTable;
    const ratings = new PageMutationObserver(records => {
      for (const record of records) {
        const node = record.target.nodeType === 1 ? record.target : record.target.parentElement;
        if (!node || node.closest(".time, .md3md-est-rating, .hpCell, .weaponCell, .moneyCell, .armorCell, .roundHistory")) continue;
        if (record.type === "childList" && record.addedNodes.length === 1 &&
            record.addedNodes[0].classList?.contains("md3md-est-rating")) continue;
        syncTable();
        updateStats?.(sourceBoard);
        break;
      }
    });
    const bindRatings = () => {
      if (liveTable && sourceBoard.contains(liveTable)) return;
      ratings.disconnect();
      liveTable = sourceBoard.querySelector(".scoreboard");
      updateStats?.(sourceBoard);
      if (!liveTable) return;
      syncTable();
      ratings.observe(liveTable, { subtree: true, childList: true, characterData: true });
    };
    bindRatings();
    new PageMutationObserver(bindRatings).observe(sourceBoard, { childList: true, subtree: true });
    // Picture-in-picture and fullscreen can be portalled outside the page root.
    const markPortals = () => {
      document.querySelectorAll("body > :is(.live-demo-pip,.live-demo-fullscreen)").forEach(node => {
        node.dataset.hltvMd3Ui = "true";
      });
    };
    const observer = new PageMutationObserver(markPortals);
    observer.observe(document.body, {childList:true});
    markPortals();
    return { section, observer };
  }
  const actions = createElement("div", "md3md-scoreboard-actions");
  const sourceModes = Array.from(sourceBoard.querySelectorAll(".pro-toggle-holder .pro-toggle"));
  const modes = sourceModes.length ? createMaterialSegmentedSet({ className: "md3md-scoreboard-modes", ariaLabel: "Scoreboard view" }) : null;
  sourceModes.forEach((sourceMode) => {
    const button = createMaterialSegmentedButton({ className: "md3md-segment", label: sourceMode.textContent.replace(/\s+/g, " ").trim(), selected: sourceMode.classList.contains("active") });
    button.setAttribute("aria-pressed", String(sourceMode.classList.contains("active")));
    button.addEventListener("click", () => sourceMode.click());
    modes.append(button);
  });
  if (modes) actions.append(modes);
  const sourceMinimapToggle = sourceBoard.querySelector(".hide-minimap-toggle");
  if (sourceMinimapToggle) {
    const button = createFilterChip({ className: "md3md-segment md3md-minimap-toggle", label: "Hide minimap" });
    button.addEventListener("click", () => sourceMinimapToggle.click());
    actions.append(button);
  }
  if (actions.childElementCount) header.append(actions);
  section.append(header);
  const content = createElement("div", "md3md-live-content");
  section.append(content);
  const copyImage = (sourceNode, className, maxWidth = 64) => {
    const data = sourceImage(sourceNode, null, maxWidth);
    if (!data) return null;
    const image = createElement("img", className || "md3md-live-image");
    image.src = data.src;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    return image;
  };
  const cleanText = (node) => node?.textContent?.replace(/\s+/g, " ").trim() || "";
  const tableLabel = (cell) => {
    const labels = [
      ["weaponCell", "Weapon"],
      ["hpCell", "Health"],
      ["armorCell", "Armor"],
      ["moneyCell", "Money"],
      ["killCell", "K"],
      ["assistCell", "A"],
      ["deathCell", "D"],
      ["adrCell", "ADR"]
    ];
    const found = labels.find(([className]) => cell.classList.contains(className));
    return found?.[1] || cleanText(cell) || cell.getAttribute("aria-label") || cell.title || "Stat";
  };
  const buildTeamScoreTable = (sourceTable) => {
    const rows = Array.from(sourceTable.rows || []);
    if (!rows.length) return null;
    const headerCells = Array.from(rows[0].cells || []);
    const teamCell = headerCells[0];
    const fields = headerCells.slice(1);
    const rating = liveRatingRows(sourceTable);
    const panel = createElement("section", "md3md-team-score-panel");
    const teamHeader = createElement("header", "md3md-team-score-header");
    const logo = copyImage(teamCell?.querySelector("img"), "md3md-team-score-logo", 48);
    if (logo) teamHeader.append(logo);
    teamHeader.append(createElement("h3", "md3md-team-score-name", cleanText(teamCell) || "Team"));
    panel.append(teamHeader);
    const scroller = createElement("div", "md3md-live-table-scroll");
    const table = createTable({ className: "md3md-live-table" });
    const thead = createElement("thead");
    const heading = createElement("tr");
    heading.append(createTableCell({ tag: "th", className: "md3md-player-heading", label: "Player" }));
    fields.forEach((cell) => heading.append(createTableCell({ tag: "th", className: "", label: tableLabel(cell) })));
    if (rating) setLiveRatingCell(heading);
    thead.append(heading);
    table.append(thead);
    const tbody = createElement("tbody");
    rows.slice(1, 7).forEach((sourceRow) => {
      const cells = Array.from(sourceRow.cells || []).filter((cell) => !cell.classList.contains("defuseKit"));
      if (!cells.length) return;
      const row = createElement("tr");
      row.append(createTableCell({ tag: "th", className: "md3md-player-cell", label: cleanText(cells[0]) || "Player" }));
      fields.forEach((field, index) => {
        const sourceCell = cells[index + 1];
        const cell = createTableCell({ tag: "td", className: "", label: void 0 });
        if (!sourceCell) {
          row.append(cell);
          return;
        }
        Array.from(sourceCell.querySelectorAll("img")).filter((image) => !/blank\.png(?:[?#]|$)/i.test(image.currentSrc || image.getAttribute("src") || "")).slice(0, 2).forEach((image) => {
          const rendered = copyImage(image, "md3md-stat-icon", 44);
          if (rendered) cell.append(rendered);
        });
        const value = cleanText(sourceCell);
        if (field.classList.contains("hpCell") && value) {
          const health = Number.parseFloat(value);
          const meter = createElement("span", "md3md-health");
          meter.setAttribute("role", "progressbar");
          meter.setAttribute("aria-label", "Health");
          meter.setAttribute("aria-valuemin", "0");
          meter.setAttribute("aria-valuemax", "100");
          if (Number.isFinite(health)) {
            const bounded = Math.max(0, Math.min(100, health));
            meter.setAttribute("aria-valuenow", String(bounded));
            const fill = createElement("span", "md3md-health-fill");
            fill.style.width = bounded + "%";
            meter.append(fill);
          }
          cell.append(createElement("span", "md3md-health-value", value), meter);
        } else if (value) {
          cell.append(createElement("span", "md3md-stat-value", value));
        }
        row.append(cell);
      });
      if (rating) setLiveRatingCell(row, rating(sourceRow));
      tbody.append(row);
    });
    table.append(tbody);
    scroller.append(table);
    panel.append(scroller);
    return panel;
  };
  const buildRoundHistory = (scoreboardData) => {
    const sourceHistory = scoreboardData?.querySelector(".roundHistory");
    if (!sourceHistory) return null;
    const sourceLines = Array.from(sourceHistory.querySelectorAll(".roundHistoryLine"));
    if (!sourceLines.length) return null;
    const panel = createElement("section", "md3md-live-panel md3md-round-history");
    panel.append(createElement("h3", "md3md-live-title", "Round history"));
    const lines = createElement("div", "md3md-history-lines");
    sourceLines.forEach((sourceLine) => {
      const isCt = /SideCT/i.test(sourceLine.className);
      const line = createElement("div", "md3md-history-line" + (isCt ? " is-ct" : " is-t"));
      line.append(createElement("span", "md3md-history-side", isCt ? "CT" : "T"));
      const dots = createElement("div", "md3md-round-dots");
      Array.from(sourceLine.querySelectorAll(":scope > .historyIcon")).slice(0, 24).forEach((sourceRound, index) => {
        const dot = createElement("span", "md3md-round-dot");
        const iconData = sourceImage(sourceRound.querySelector("img"), null, 22);
        if (iconData?.src) {
          const icon = createElement("img", "md3md-round-icon");
          icon.src = iconData.src;
          icon.alt = "";
          icon.loading = "lazy";
          icon.decoding = "async";
          dot.append(icon);
        }
        dot.title = "Round " + (index + 1) + " · " + (isCt ? "Counter-Terrorist" : "Terrorist");
        dots.append(dot);
      });
      line.append(dots);
      lines.append(line);
    });
    panel.append(lines);
    return panel;
  };
  const buildGameLog = (sourceLog) => {
    if (!sourceLog) return null;
    const panel = createElement("section", "md3md-live-panel md3md-game-log");
    panel.append(createElement("h3", "md3md-live-title", "Game log"));
    const mapSource = sourceLog.querySelector(".gamelog-2d-mini-map-map");
    if (mapSource) {
      const map = createElement("figure", "md3md-minimap");
      const image = copyImage(mapSource, "md3md-minimap-image", 640);
      if (image) {
        image.alt = "Tactical minimap";
        map.append(image);
        panel.append(map);
      }
    }
    const events = createList({ tag: "ol", className: "md3md-event-list" });
    Array.from(sourceLog.querySelectorAll(".gamelogBox")).slice(-60).forEach((sourceEvent) => {
      const roundEnd = sourceEvent.classList.contains("winnerCT") || sourceEvent.classList.contains("winnerTERRORIST");
      const roundStart = sourceEvent.classList.contains("roundStart");
      const event = createListItem({className:"md3md-event" + (roundEnd ? " is-round-end" : "") + (roundStart ? " is-round-start" : ""),label:undefined});
      event.append(createElement("span", "md3md-event-copy", cleanText(sourceEvent) || "Match event"));
      const images = Array.from(sourceEvent.querySelectorAll("img")).filter((image) => {
        const src = image.currentSrc || image.getAttribute("src") || "";
        return /\/scoreboard\/weapons\//i.test(src) && !/blank\.png(?:[?#]|$)/i.test(src);
      });
      if (images.length) {
        const icons = createElement("span", "md3md-event-icons");
        images.slice(0, 3).forEach((sourceIcon) => {
          const icon = copyImage(sourceIcon, "md3md-event-icon", 42);
          if (icon) icons.append(icon);
        });
        if (icons.childElementCount) event.append(icons);
      }
      events.append(event);
    });
    if (events.childElementCount) panel.append(events);
    return panel;
  };
  const buildWinProbability = (sourceMeter) => {
    if (!sourceMeter) return null;
    const sourceTeams = Array.from(sourceMeter.querySelectorAll(".win-o-meter-team")).slice(0, 2);
    const lines = Array.from(sourceMeter.querySelectorAll(".win-o-meter-line"));
    const valueAt = (index) => cleanText(sourceTeams[index]).match(/\d+(?:\.\d+)?%/)?.[0] || "—";
    const names = [
      sourceText(source, [".team1-gradient .teamName"]) || "Team 1",
      sourceText(source, [".team2-gradient .teamName"]) || "Team 2"
    ];
    const widthAt = (name) => Number.parseFloat(lines.find((line) => line.classList.contains(name))?.style.width || "0") || 0;
    const panel = createElement("section", "md3md-live-panel md3md-win-probability");
    panel.append(createElement("h3", "md3md-live-title", "Live win probability"));
    const bar = createElement("div", "md3md-probability-bar");
    [[widthAt("team1"), "team-one"], [widthAt("ot"), "overtime"], [widthAt("team2"), "team-two"]].forEach(([width, kind]) => {
      if (width <= 0) return;
      const segment = createElement("span", "md3md-probability-segment " + kind);
      segment.style.flexBasis = Math.max(0, Math.min(100, width)) + "%";
      bar.append(segment);
    });
    panel.append(bar);
    const labels = createElement("div", "md3md-probability-labels");
    [0, 1].forEach((index) => {
      const item = createElement("div", "md3md-probability-team");
      const logo = copyImage(sourceTeams[index]?.querySelector("img"), "md3md-probability-logo", 48);
      if (logo) item.append(logo);
      const sourceLogo = sourceTeams[index]?.querySelector("img");
      const sourceTeamName = sourceLogo?.getAttribute("title")?.trim() || sourceLogo?.getAttribute("alt")?.trim() || names[index];
      item.append(createElement("span", "md3md-probability-name", sourceTeamName), createElement("strong", "md3md-probability-value", valueAt(index)));
      labels.append(item);
    });
    const overtimeLine = sourceMeter.querySelector(".win-o-meter-line-container .ot");
    const overtimeParts = Array.from(overtimeLine?.querySelectorAll('.team-offset') || []).map(cleanText).filter(Boolean);
    const overtime = overtimeParts.length ? overtimeParts.join(' · ') : cleanText(overtimeLine);
    if (overtime) labels.append(createElement("span", "md3md-overtime-value", overtime));
    panel.append(labels);
    return panel;
  };
  let refreshTimer = 0;
  let lastSnapshot = "";
  const render = () => {
    refreshTimer = 0;
    const scoreboardData = sourceBoard.querySelector(".scoreboard .standard-box.backgroundContainer");
    const gameLog = sourceBoard.querySelector(".standard-box.gamelog");
    const winMeter = sourceBoard.querySelector(".win-o-meter");
    const watchedNodes = [scoreboardData, gameLog, winMeter];
    const snapshot = watchedNodes.map((node) => node ? node.className + "|" + node.textContent.replace(/\s+/g, " ").trim() + "|" + Array.from(node.querySelectorAll("img")).map((img) => img.currentSrc || img.getAttribute("src") || "").join(",") + "|" + Array.from(node.querySelectorAll("[style]")).map((item) => item.getAttribute("style")).join(",") : "").join("\n") + "|" + sourceModes.map((mode) => mode.className).join("|") + "|" + (sourceMinimapToggle?.className || "");
    sourceModes.forEach((sourceMode, index) => {
      const button = modes?.querySelectorAll(".md3md-segment")[index];
      if (button) {
        button.selected = sourceMode.classList.contains("active");
        button.setAttribute("aria-pressed", String(button.selected));
      }
    });
    const minimapButton = actions.querySelector(".md3md-minimap-toggle");
    const minimapVisible = Boolean(gameLog?.querySelector(".gamelog-2d-mini-map"));
    if (minimapButton && sourceMinimapToggle) {
      minimapButton.label = minimapVisible ? "Hide minimap" : "Show minimap";
      minimapButton.selected = minimapVisible;
      minimapButton.setAttribute("aria-pressed", String(minimapVisible));
    }
    if (snapshot === lastSnapshot) return;
    lastSnapshot = snapshot;
    updateStats?.(sourceBoard);
    const fragment = document.createDocumentFragment();
    const topbar = scoreboardData?.querySelector(".topbarBg");
    const round = cleanText(topbar?.querySelector(".round"));
    const score = cleanText(topbar?.querySelector(".score"));
    const timer = cleanText(topbar?.querySelector(".time"));
    const meta = createElement("div", "md3md-round-summary");
    if (round) meta.append(createElement("span", "md3md-round-number", round));
    if (score) meta.append(createElement("strong", "md3md-round-score", score));
    if (timer) meta.append(createElement("span", "md3md-round-time", timer));
    if (meta.childElementCount) fragment.append(meta);
    const liveTables = Array.from(scoreboardData?.querySelectorAll("table.team") || []);
    const teams = createElement("div", "md3md-team-score-grid");
    liveTables.slice(0, 2).forEach((table) => {
      const panel = buildTeamScoreTable(table);
      if (panel) teams.append(panel);
    });
    if (teams.childElementCount) fragment.append(teams);
    const history2 = buildRoundHistory(scoreboardData);
    if (history2) fragment.append(history2);
    const lowerPanels = createElement("div", "md3md-live-secondary-grid");
    const gameLogPanel = buildGameLog(gameLog);
    const probabilityPanel = buildWinProbability(winMeter);
    if (gameLogPanel) lowerPanels.append(gameLogPanel);
    if (probabilityPanel) lowerPanels.append(probabilityPanel);
    if (lowerPanels.childElementCount) fragment.append(lowerPanels);
    content.replaceChildren(fragment);
  };
  const scheduleRender = () => {
    if (refreshTimer) return;
    refreshTimer = pageTimeout(render, 180);
  };
  render();
  const renderSourceSelector = ".scoreboard, .standard-box.gamelog, .win-o-meter, .pro-toggle-holder, .hide-minimap-toggle";
  const hasRenderSource = (node) => node instanceof Element && (node.matches(renderSourceSelector) || Boolean(node.querySelector(renderSourceSelector)));
  const observer = new PageMutationObserver((records) => {
    for (const record of records) {
      const target = record.target instanceof Element ? record.target : record.target.parentElement;
      if (!target) continue;
      if (record.type === "attributes" && record.attributeName === "style" && !target.matches(".win-o-meter-line")) continue;
      if (target.closest(renderSourceSelector)) {
        scheduleRender();
        return;
      }
      if (record.type === "childList" && [...record.addedNodes, ...record.removedNodes].some(hasRenderSource)) {
        scheduleRender();
        return;
      }
    }
  });
  observer.observe(sourceBoard, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "style", "src", "aria-hidden", "width", "height"]
  });
  return { section, observer };
}
export {
  buildMatchScoreboard
};
