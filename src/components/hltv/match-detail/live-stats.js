import { bilingual } from "../../../core/language.js";
import { createTable } from "../../collections/table.js";
import { createElement } from "../../foundation/element.js";
import { nodeText } from "../../foundation/text.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { liveStatReader, formatLiveRating } from "./live-rating.js";
import { scorebotAdvancedRows } from "./scorebot-advanced.js";

export function currentMap(board) {
  const bar = board?.querySelector(".scoreboard .topbarBg");
  const round = nodeText(bar?.querySelector(".currentRoundText, .round"));
  const name = round.match(/[-–]\s*([a-z0-9_]+)$/i)?.[1] ||
    board?.className.match(/\blive-map-de_([a-z0-9_]+)/i)?.[1] || "";
  const map = name.replace(/^de_/i, "").replace(/^./, c => c.toUpperCase());
  const teams = Array.from(board?.querySelectorAll(".scoreboard table.team") || []).slice(0, 2);
  if (!teams.some(team => team.querySelector("tbody tr:not(.placeholder) .killCell"))) return null;
  return { map, round: round.match(/\d+/)?.[0], teams };
}

function setText(cell, text) {
  if (cell.textContent !== text) cell.textContent = text;
}

function buildTeamPanel() {
  const panel = createElement("div", "md3md-stats-panel");
  const caption = createElement("div", "md3md-stats-team");
  const name = createElement("span", "md3md-text-link");
  caption.append(name);
  const scroll = createElement("div", "md3md-table-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  const table = createTable({ className: "md3md-stats-table md3md-live-stats" });
  const row = table.createTHead().insertRow();
  const titles = [bilingual("Player", "选手"), "K-D", bilingual("Swing", "回合贡献"), "ADR", "KAST"];
  for (const title of titles) {
    const th = createElement("th", "", title);
    th.scope = "col";
    row.append(th);
  }
  row.cells[0].className = "md3md-stat-player";
  const ratingHeader = createElement("th", "", "Rating 3.0");
  ratingHeader.scope = "col";
  ratingHeader.title = bilingual("OpenRating estimate for this map only", "OpenRating 当前地图估算值，非官方评分");
  const body = table.createTBody();
  scroll.append(table);
  panel.append(caption, scroll);
  let logoSrc;
  function update(team, advancedRows) {
    const header = team.rows[0];
    const teamName = nodeText(header.querySelector(".teamName") || header.cells[0]);
    if (name.textContent !== teamName) {
      setText(name, teamName);
      scroll.setAttribute("aria-label", teamName + bilingual(" live stats", " 实时数据"));
    }
    const logo = sourceImage(header, ".teamName img", 32);
    if (logoSrc !== logo?.src) {
      logoSrc = logo?.src;
      caption.querySelector("img")?.remove();
      if (logo) caption.prepend(appendDataImage(caption, logo, "md3md-small-logo", ""));
    }
    const { read, showRating } = liveStatReader(team);
    if (showRating && !ratingHeader.parentNode) row.append(ratingHeader);
    if (!showRating && ratingHeader.parentNode) ratingHeader.remove();
    let index = 0;
    for (const player of team.querySelectorAll("tbody tr:not(.placeholder)")) {
      const nick = nodeText(player.querySelector(".nameCell") || player.cells[0]);
      if (!nick || !player.querySelector(".killCell")) continue;
      const stats = read(player);
      const count = value => value?.trim().match(/^\d+/)?.[0] ?? "—";
      const hidden = advancedRows?.get(player);
      stats.kast ??= hidden?.kast;
      stats.multi ??= hidden?.multi;
      const swing = nodeText(player.querySelector(".pro-swing")) || hidden?.swing;
      const values = [nick, count(stats.kills) + "-" + count(stats.deaths),
        swing && swing !== "-" ? swing : "—", stats.adr || "—", stats.kast || "—"];
      let line = body.rows[index++];
      if (!line) {
        line = body.insertRow();
        const th = createElement("th", "md3md-stat-player md3md-text-link");
        th.scope = "row";
        line.append(th);
        for (let i = 1; i < titles.length; i++) line.insertCell();
      }
      values.forEach((value, i) => setText(line.cells[i], value));
      const cell = line.cells[titles.length];
      if (showRating) {
        const rating = formatLiveRating(stats);
        if (!cell) line.insertCell().title = ratingHeader.title;
        setText(line.lastElementChild, rating === "—" ? rating : "≈" + rating);
      } else {
        cell?.remove();
      }
    }
    while (body.rows.length > index) body.deleteRow(-1);
  }
  return { panel, update };
}

// Keep table nodes, scroll positions and keyboard focus across Scorebot updates.
export function createLiveStatsView() {
  const panels = [buildTeamPanel(), buildTeamPanel()];
  return {
    mount(container) { container.replaceChildren(...panels.map(p => p.panel)); },
    update({ teams, round }) {
      const normal = teams.some(team => !team.rows[0]?.querySelector(".pro-kast"));
      const advancedRows = normal ? scorebotAdvancedRows(teams, round) : null;
      panels.forEach(({ panel, update }, i) => {
        if (panel.hidden === !!teams[i]) panel.hidden = !teams[i];
        if (teams[i]) update(teams[i], advancedRows);
      });
      return normal;
    }
  };
}
