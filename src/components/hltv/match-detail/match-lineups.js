import { setPortraitTeam } from "../../media/player-portrait.js";
import { appendPlayerPortrait } from "../../media/portrait-placeholder.js";
import { createNativeButton } from "../../actions/native-button.js";
import { createTable } from "../../collections/table.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { matchIdentity } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { nodeText } from "../../foundation/text.js";
import { easing, playMotion } from "../../foundation/motion.js";
function parseData(value) {
  try { return JSON.parse(value || "{}") || {}; } catch { return {}; }
}
function comparisonPortrait(player, team) {
  const src = player.bodyshotUrl || player.playerPictureUrl;
  const photo = player.profileLinkUrl?.startsWith("/player/")
    ? dataAnchor(player.profileLinkUrl, "md3md-compare-photo")
    : createElement("div", "md3md-compare-photo");
  appendPlayerPortrait(photo, {src}, "md3md-compare-portrait", player.nickname);
  photo.classList.add("md3-portrait-backdrop");
  setPortraitTeam(photo, team, team?.querySelector(".box-headline .logo"));
  return photo;
}
function comparisonValue(value) {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? number : null;
}
function playerComparison(lineups) {
  const host = lineups.querySelector(".lineups-compare-container");
  if (!host) return null;
  const teamNodes = lineups.querySelectorAll(".lineup");
  const teams = [1,2].map(n => parseData(host.getAttribute("data-team" + n + "-players-data")));
  const chosen = teams.map((players,i) => players[host.getAttribute("data-team" + (i+1) + "-player-selected")] || Object.values(players)[0]);
  if (!chosen.every(Boolean)) return null;
  const links = parseData(host.dataset.compareLinks);
  const players = new Map();
  const panel = createElement("div","md3md-comparison");
  const table = createTable({className:"md3md-comparison-table",label:"Player comparison · Past 3 months"});
  const stats = createElement("div","md3md-compare-stats");
  const actions = createElement("div","md3md-compare-links");
  stats.append(createElement("h3","md3md-live-title","Highlighted stats · Past 3 months"),table);
  panel.append(stats,actions);
  const head = table.createTHead().insertRow();
  const body = table.createTBody();
  const pickers = teams.map((team,index) => {
    const cell = createElement("th");
    cell.scope = "col";
    const select = createElement("select","md3md-compare-picker");
    select.setAttribute("aria-label","Team " + (index + 1) + " player for comparison");
    for (const [id,player] of Object.entries(team)) {
      const option = createElement("option","",player.nickname);
      option.value = id;
      option.selected = player === chosen[index];
      select.append(option);
    }
    select.addEventListener("change", () => choose(index, select.value));
    cell.append(select);
    head.append(cell);
    if (!index) head.append(createElement("th","","Statistic"));
    return select;
  });
  function choose(index, id) {
    const player = teams[index][id];
    if (!player || chosen[index] === player) return;
    chosen[index] = player;
    pickers[index].value = id;
    render();
    const portrait = panel.querySelectorAll(".md3md-compare-photo")[index];
    if (portrait) playMotion(portrait, [{ opacity: 0, scale: '.96' }, { opacity: 1, scale: '1' }], 200, easing.enter);
  }
  function render() {
    const [left,right] = chosen;
    const [leftPhoto,rightPhoto] = chosen.map((player, index) => comparisonPortrait(player, teamNodes[index]));
    players.forEach((photo,player) => {
      const selected = chosen.includes(player);
      if (photo.getAttribute("aria-pressed") !== String(selected)) photo.setAttribute("aria-pressed", String(selected));
      photo.parentElement.classList.toggle("is-compared", selected);
    });
    panel.querySelectorAll(".md3md-compare-photo").forEach(photo => photo.remove());
    if (leftPhoto && rightPhoto) {
      stats.before(leftPhoto);
      stats.after(rightPhoto);
    }
    const rows = [["rating","Rating"],["kpr","Kills per round"],["dpr","Deaths per round"],["kast","KAST"],["multiKillRating","Multi-kill rating"],["roundSwing","Round swing"],["adr","Average damage per round"]];
    body.replaceChildren();
    for (const [key,label] of rows) {
      const tr = body.insertRow();
      const metric = createElement("th","",label);
      metric.scope = "row";
      const cells = chosen.map(player => createElement("td","",player[key] ?? "—"));
      const [a,b] = chosen.map(player => comparisonValue(player[key]));
      if (a !== null && b !== null && a !== b) {
        const leftLeads = key === "dpr" ? a < b : a > b;
        cells[leftLeads ? 0 : 1].classList.add("md3md-stat-lead");
      }
      tr.append(cells[0],metric,cells[1]);
    }
    actions.replaceChildren();
    const destinations = [[left.statsLinkUrl,left.nickname + " stats"],[links[left.playerId]?.[right.playerId],"Full comparison"],[right.statsLinkUrl,right.nickname + " stats"]];
    destinations.forEach(([href,label],i) => {
      if (!href?.startsWith("/stats/")) return;
      const link = dataAnchor(href,"md3md-action",label);
      link.style.gridColumn = String(i + 1);
      actions.append(link);
    });
  }
  return {panel, teams, players, choose, render};
}
function buildMatchLineups(source) {
  const lineups = source.querySelector(".lineups");
  if (!lineups) return null;
  const section = createCard({ tag: "section", className: "md3md-card", label: void 0 });
  section.id = "hltv-md3-match-lineups";
  section.append(createElement("h2", "md3md-card-title", "Lineups"));
  const grid = createElement("div", "md3md-lineup-grid");
  const comparison = playerComparison(lineups);
  lineups.querySelectorAll(".lineup").forEach((team,index) => {
    const panel = createElement("section", "md3md-lineup-team");
    const header = createElement("header", "md3md-stats-team");
    const logo = sourceImage(team, ".box-headline .logo", 32);
    if (logo) appendDataImage(header, logo, "md3md-small-logo", "");
    setPortraitTeam(panel, team, team.querySelector(".box-headline .logo"));
    header.append(matchIdentity(team, '.box-headline a[href*="/team/"]', "md3md-text-link"));
    const ranks = createElement("div", "md3md-lineup-ranks");
    team.querySelectorAll(".ranking-badge").forEach(rank => {
      const href = rank.getAttribute("href");
      ranks.append(href ? dataAnchor(href, "md3md-action", nodeText(rank)) : createElement("span", "", nodeText(rank)));
    });
    if (ranks.childElementCount) header.append(ranks);
    const players = createElement("div", "md3md-lineup-players");
    team.querySelectorAll(".player-image").forEach((cell) => {
      const original = cell.querySelector('a[href*="/player/"]');
      const id = cell.querySelector("[data-player-id]")?.dataset.playerId || original?.getAttribute("href")?.match(/\/player\/(\d+)/)?.[1];
      const info = comparison?.teams[index]?.[id];
      const href = original?.getAttribute("href") || info?.profileLinkUrl || (id && /^\d+$/.test(id) ? "/player/" + id + "/-" : "");
      const label = Array.from(team.querySelectorAll(".player:not(.player-image) a, .player:not(.player-image) [data-player-id]")).find(a => (id && a.dataset.playerId === id) || (href && a.getAttribute("href") === href));
      const portrait = sourceImage(cell, ".player-photo", 100);
      const nickname = info?.nickname || sourceText(label, [".text-ellipsis"]) || portrait?.alt?.match(/'([^']+)'/)?.[1] || nodeText(label);
      const player = createElement("div", "md3md-lineup-player");
      const photo = info ? createNativeButton({
        className: "md3md-lineup-photo",
        ariaLabel: "Compare " + nickname,
        onClick: () => comparison.choose(index, id)
      }) : createElement("span", "md3md-lineup-photo");
      if (info) photo.title = "Compare " + nickname;
      appendPlayerPortrait(photo, portrait, "md3md-lineup-portrait md3-portrait-backdrop");
      const name = href.startsWith("/player/") || original
        ? dataAnchor(href, "md3md-lineup-name", nickname)
        : createElement("span", "md3md-lineup-name", nickname);
      name.title = portrait?.alt || nickname;
      const flag = sourceImage(label, ".flag", 20);
      if (flag) appendPlayerFlag(name, flag, "md3md-flag");
      player.append(photo,name);
      const role = cell.querySelector(".role-pill[title]")?.title;
      if (role) photo.append(createElement("span", "md3md-player-role", role === "Main AWPer" ? "AWPer" : role === "In-game leader" ? "IGL" : role));
      if (info) comparison.players.set(info,photo);
      players.append(player);
    });
    panel.append(header, players);
    grid.append(panel);
  });
  section.append(grid);
  if (comparison) {
    comparison.render();
    section.append(comparison.panel);
  }
  return section;
}
export {
  buildMatchLineups
};
