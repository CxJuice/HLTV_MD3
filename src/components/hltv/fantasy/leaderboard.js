import { createTabTrigger } from "../../navigation/tab-trigger.js";
import { createStatus } from "../../communication/status.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createCard } from "../../containment/card.js";

import { pageTimeout } from "../../../core/resources.js";
function renderFantasyLeaderboard(source, content) {
  if (!source || !content) return;
  content.replaceChildren();
  const active = source.querySelector(".season-tab-content:not(.hidden)") || source.querySelector(".season-tab-content");
  const heading = sourceText(active, [".leaderboard-headline"]);
  if (heading) content.append(createElement("h3", "md3fant-leaderboard-heading", heading.replace(/\s*LEADERBOARD\s*$/i, "").trim()));
  const table = active?.querySelector(".leaderboard-table");
  const rows = Array.from(table?.querySelectorAll("tbody > a.tr-wrapper") || []);
  const list = createElement("div", "md3fant-leaderboard-list");
  rows.forEach((row) => {
    const cells = Array.from(row.querySelectorAll("tr > td"));
    if (cells.length < 5) return;
    const card = dataAnchor(row.getAttribute("href"), "md3fant-leader-row");
    card.append(createElement("span", "md3fant-rank", cells[0].textContent.trim()));
    const player = createElement("span", "md3fant-player");
    const flag = sourceImage(cells[1], "img.flag");
    if (flag) appendDataImage(player, flag, "md3fant-flag", "");
    player.append(createElement("strong", "", cells[1].textContent.trim()));
    card.append(player);
    const stats = createElement("span", "md3fant-player-stats");
    const games = cells[2]?.textContent.replace(/\s+/g, " ").trim();
    const prize = cells[3]?.textContent.replace(/\s+/g, " ").trim();
    const liveScore = cells[4]?.textContent.replace(/\s+/g, " ").trim();
    const points = cells[5]?.textContent.replace(/\s+/g, " ").trim();
    if (games) stats.append(createElement("span", "", games));
    if (prize) stats.append(createElement("span", "", "Prize " + prize));
    if (liveScore) stats.append(createElement("span", "", "Live " + liveScore));
    if (points) stats.append(createElement("strong", "", points + " pts"));
    card.append(stats);
    list.append(card);
  });
  if (!list.childElementCount) list.append(createStatus({tag:"p",className:"md3fant-empty",label:"Leaderboard details are loading.",kind:"status"}));
  content.append(list);
  const pagination = active?.querySelector(".season-leaderboard-table-search-and-pagination");
  if (pagination) {
    const nav = createElement("nav", "md3fant-pagination");
    nav.setAttribute("aria-label", "Fantasy leaderboard pages");
    const summary = sourceText(pagination, [".pagination-text", ".page-count"]) || pagination.textContent.replace(/\s+/g, " ").trim();
    if (summary) nav.append(createElement("span", "md3fant-page-summary", summary));
    Array.from(pagination.querySelectorAll("a[href]")).forEach((item) => {
      const label = item.querySelector(".fa-chevron-left") ? "Previous" : "Next";
      nav.append(dataAnchor(item.getAttribute("href"), "md3fant-page-link", item.textContent.trim() || label));
    });
    content.append(nav);
  }
}
function buildFantasyLeaderboard(source) {
  if (!source) return null;
  const section = createCard({ tag: "section", className: "md3fant-card md3fant-leaderboard", label: void 0 });
  const header = createElement("header", "md3fant-card-header");
  header.append(createElement("h2", "md3fant-section-title", "Fantasy leaderboard"));
  section.append(header);
  const tabsSource = source.querySelector(".season-standing-tabs");
  const content = createElement("div", "md3fant-leaderboard-content");
  if (tabsSource?.children.length) {
    const tabs = createElement("nav", "md3fant-tabs");
    tabs.setAttribute("aria-label", "Fantasy leaderboard views");
    Array.from(tabsSource.children).forEach((sourceTab, index) => {
      const button = createTabTrigger({ className: "md3fant-tab" + (sourceTab.classList.contains("selected") ? " is-active" : ""), label: sourceTab.textContent.trim() });
      button.type = "button";
      button.setAttribute("aria-selected", sourceTab.classList.contains("selected") ? "true" : "false");
      button.addEventListener("click", () => {
        sourceTab.click();
        tabs.querySelectorAll(".md3fant-tab").forEach((tab) => {
          const selected = tab === button;
          tab.classList.toggle("is-active", selected);
          tab.setAttribute("aria-selected", String(selected));
        });
        pageTimeout(() => renderFantasyLeaderboard(source, content), 240);
      });
      if (index === 0) button.setAttribute("tabindex", "0");
      tabs.append(button);
    });
    section.append(tabs);
  }
  section.append(content);
  renderFantasyLeaderboard(source, content);
  return section;
}
export {
  buildFantasyLeaderboard,
  renderFantasyLeaderboard
};
