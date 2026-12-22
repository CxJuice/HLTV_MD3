import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { revealContent } from "../../foundation/motion.js";
import { matchIdentity } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { nodeText } from "../../foundation/text.js";
import { createButton } from "../../actions/button.js";
import { createFilterSet } from "../../selection/chips.js";
function buildMatchHistory(source, badges) {
  const native = source.querySelector(".past-matches");
  if (!native) return null;
  const section = createCard({ tag: "section", className: "md3md-card", label: void 0 });
  section.id = "hltv-md3-match-history";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", "Matches, past 3 months"));
  const filters = createElement("div", "md3md-filter-group");
  filters.setAttribute("role", "group");
  filters.setAttribute("aria-label", "Past matches roster");
  const grid = createElement("div", "md3md-history-grid");
  const render = (mode) => {
    grid.replaceChildren();
    native.querySelector("[data-past-matches-" + mode + "]")?.querySelectorAll(".past-matches-box").forEach((team) => {
      const panel = createElement("section", "md3md-history-team");
      const heading = createElement("header", "md3md-history-heading");
      heading.append(matchIdentity(team, ".past-matches-headline a", "md3md-stats-team md3md-text-link"));
      panel.append(heading);
      const list = createElement("div", "md3md-history-list");
      const rows = Array.from(team.querySelectorAll("tr")).filter(row =>
        row.querySelector(".past-matches-team a[href]") && row.querySelector(".past-matches-score a[href]"));
      const wins = rows.filter(row => row.querySelector(".past-matches-score a.won")).length;
      const losses = rows.filter(row => row.querySelector(".past-matches-score a.lost")).length;
      if (rows.length && wins + losses === rows.length) {
        heading.append(createElement("span", "md3md-history-record", wins + " W · " + losses + " L"));
      }
      let expanded = false;
      const renderRows = () => {
        list.replaceChildren();
        if (!rows.length) {
          const empty = sourceText(team, [".past-matches-empty"]) || "No matches in the past 3 months";
          list.append(createElement("p", "md3md-history-empty", empty));
        }
        rows.slice(0, expanded ? rows.length : 6).forEach((nativeRow) => {
          const opponent = nativeRow.querySelector(".past-matches-team a[href]");
          const score = nativeRow.querySelector(".past-matches-score a[href]");
          const row = createElement("div", "md3md-history-row");
          const copy = createElement("span", "md3md-history-copy");
          const opponentLink = dataAnchor(opponent.getAttribute("href"), "md3md-text-link md3md-history-opponent");
          const flag = sourceImage(nativeRow, ".past-matches-team .flag", 24);
          if (flag) {
            badges?.(opponentLink, nodeText(opponent), flag);
            appendDataImage(opponentLink, flag, "md3md-flag", flag.alt || "");
          }
          opponentLink.append(createElement("span", "", nodeText(opponent)));
          copy.append(opponentLink);
          const time = sourceText(nativeRow, [".past-matches-time-ago"]);
          if (time) copy.append(createElement("small", "", time));
          const result = dataAnchor(score.getAttribute("href"), "md3md-text-link md3md-history-result");
          result.setAttribute("aria-label", nodeText(opponent) + ": " + nodeText(score) + ", match details");
          result.append(createElement("strong", score.classList.contains("won") ? "md3md-positive" : score.classList.contains("lost") ? "md3md-negative" : "", nodeText(score)));
          const format = sourceText(nativeRow, [".past-matches-map"]).toUpperCase();
          const mapHref = nativeRow.querySelector(".past-matches-map a[href]")?.getAttribute("href");
          const map = mapHref && format ? dataAnchor(mapHref, "md3md-history-format", format)
            : createElement("span", "md3md-history-format", format);
          if (mapHref && format) map.setAttribute("aria-label", nodeText(opponent) + " · " + format + " match details");
          row.append(copy, map, result);
          list.append(row);
        });
      };
      renderRows();
      panel.append(list);
      if (rows.length > 6) {
        const more = createButton({ variant: "text", label: "Show all " + rows.length + " matches", className: "md3-result-action md3md-history-more", onClick: null, href: void 0 });
        more.type = "button";
        more.setAttribute("aria-expanded", "false");
        more.addEventListener("click", () => {
          expanded = !expanded;
          more.setAttribute("aria-expanded", String(expanded));
          more.textContent = expanded ? "Show fewer matches" : "Show all " + rows.length + " matches";
          renderRows();
        });
        panel.append(more);
      }
      grid.append(panel);
    });
  };
  let current = native.querySelector("[data-past-matches-core-button].selected") ? "core" : "team";
  filters.append(createFilterSet({
    label: "Past matches roster",
    items: ["core", "team"].map(mode => ({ label: mode === "core" ? "Core" : "Team", value: mode, selected: mode === current })),
    onSelect: mode => {
      if (current === mode) return;
      current = mode;
      render(mode);
      revealContent(grid);
    }
  }));
  header.append(filters);
  section.append(header, grid);
  render(current);
  return section;
}
export {
  buildMatchHistory
};
