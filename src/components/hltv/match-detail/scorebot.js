import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { PageMutationObserver } from "../../../core/resources.js";
import { syncLiveRatings } from "./live-rating.js";
import { installLivePanel } from "./panel-ui.js";
import { fitLiveMap } from "./live-map.js";

// Keep the rating observer off the minimap, player markers and kill feed.
function createRatingBinding(sourceBoard, teamOne, updateStats) {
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
  return function bindRatings() {
    if (liveTable && sourceBoard.contains(liveTable)) return;
    ratings.disconnect();
    liveTable = sourceBoard.querySelector(".scoreboard");
    updateStats?.(sourceBoard);
    if (!liveTable) return;
    syncTable();
    ratings.observe(liveTable, { subtree: true, childList: true, characterData: true });
  };
}

function markPortals() {
  // Picture-in-picture and fullscreen can be portalled outside the page root.
  for (const node of document.querySelectorAll("body > :is(.live-demo-pip,.live-demo-fullscreen)")) {
    node.dataset.hltvMd3Ui = "true";
  }
}

export function mountScorebot({ source, sourceBoard, section, header, updateStats }, parent) {
  // HLTV scopes the win probability layout to .match-page. The live client
  // may render .scorebot INSIDE the board after this mount has been created.
  const mount = createElement("div", "md3md-native-scorebot match-page");
  const host = parent && parent !== source && source.contains(parent) ? parent : sourceBoard;
  if (host === sourceBoard && !sourceBoard.matches(".scorebot") && !sourceBoard.querySelector(".scorebot")) {
    mount.classList.add("scorebot");
  }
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
  original.searchParams.set("hltv-md3-source", "1");
  original.hash = "scoreboardElement";
  const link = createElement("a", "md3md-text-link", "Open original");
  link.href = original.href;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  header.append(link);
  section.dataset.md3TransientDisclosure = "true";
  mount.append(host);
  section.append(createElement("p", "md3md-awaiting-feed", "Waiting for live data"), mount);
  fitLiveMap(mount);
  const teamOne = sourceText(source, [".team1-gradient .teamName"]);
  installLivePanel(sourceBoard, createRatingBinding(sourceBoard, teamOne, updateStats));
  const observer = new PageMutationObserver(markPortals);
  observer.observe(document.body, { childList: true });
  markPortals();
  return { section, observer };
}
