import { createButton } from "../../actions/button.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { matchIdentity } from "./model.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { createTable, createTableCell } from "../../collections/table.js";
import { dataAnchor } from "../../navigation/link.js";
import { nodeText } from "../../foundation/text.js";
import { appendDataImage } from "../../media/image.js";
function buildMatchMeetings(source, badges) {
  const native = source.querySelector(".head-to-head:not(.head-to-head-listing)");
  if (!native) return null;
  const section = createCard({ tag: "section", className: "md3md-card", label: void 0 });
  section.append(createElement("h2", "md3md-card-title", "Head to head"));
  const summary = createElement("div", "md3md-h2h-summary");
  const figures = Array.from(native.querySelectorAll(".flexbox-column"));
  const listing = source.querySelector(".head-to-head-listing:not(.show-all)");
  if (!listing?.querySelector("tr") && figures.length === 3 && figures.every(item => sourceText(item, [".bold"]) === "0")) {
    summary.classList.add("md3md-h2h-empty");
    summary.append(createElement("span", "", "No previous meetings"));
    section.append(summary);
    return section;
  }
  [".team1", null, ".team2"].forEach((selector, i) => {
    const item = createElement("div", "md3md-h2h-item");
    if (selector) item.append(matchIdentity(native.querySelector(selector), "a", "md3md-text-link"));
    item.append(createElement("strong", "", sourceText(figures[i], [".bold"])), createElement("span", "", sourceText(figures[i], [".description"])));
    summary.append(item);
  });
  section.append(summary);
  if (listing?.querySelector("tr")) {
    const scroll = createElement("div", "md3md-table-scroll");
    scroll.tabIndex = 0;
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", "Previous meetings");
    const table = createTable({ className: "md3md-meetings-table" });
    const thead = createElement("thead");
    const heading = createElement("tr");
    ["Date", "Team 1", "Team 2", "Event", "Map", "Result"].forEach((title) => {
      const th = createTableCell({ tag: "th", className: "", label: title });
      th.scope = "col";
      heading.append(th);
    });
    thead.append(heading);
    const body = createElement("tbody");
    const extraRows = [];
    listing.querySelectorAll("tr").forEach((row) => {
      const rendered = createElement("tr");
      // HLTV chooses the cutoff at a series boundary, not a fixed map count.
      if (row.matches(".hidden,[hidden]")) {
        rendered.hidden = true;
        extraRows.push(rendered);
      }
      if (row.classList.contains("alt")) rendered.classList.add("md3md-meeting-alt");
      const date = row.querySelector(".date a");
      const event = row.querySelector(".event a");
      const first = createTableCell({ tag: "td", className: "", label: void 0 });
      if (date) first.append(dataAnchor(date.getAttribute("href"), "md3md-text-link", nodeText(date)));
      const second = createTableCell({ tag: "td", className: "", label: void 0 });
      if (event) second.append(dataAnchor(event.getAttribute("href"), "md3md-text-link", nodeText(event)));
      const result = createTableCell({ tag: "td", className: "md3md-meeting-score", label: void 0 });
      result.setAttribute("aria-label", sourceText(row, [".team1"]) + " versus " + sourceText(row, [".team2"]));
      result.title = [".team1", ".team2"].map((selector) => {
        const team = row.querySelector(selector);
        return team?.title ? nodeText(team) + ": " + team.title : "";
      }).filter(Boolean).join(" | ");
      row.querySelectorAll(".result span").forEach((score, index) => {
        if (index) result.append(document.createTextNode(" : "));
        result.append(createElement("strong", score.classList.contains("won") ? "md3md-positive" : score.classList.contains("lost") ? "md3md-negative" : "", nodeText(score)));
      });
      const teams = [".team1", ".team2"].map((selector) => {
        const nativeTeam = row.querySelector(selector);
        const cell = createTableCell({ tag: "td", className: "md3md-meeting-team", label: void 0 });
        const identity = matchIdentity(nativeTeam, "a", "md3md-text-link");
        const flag = sourceImage(nativeTeam, ".flag", 24);
        if (flag) {
          const icon = appendDataImage(createElement("span"), flag, "md3md-flag", flag.alt || "");
          if (icon) identity.prepend(icon);
          badges?.(identity, identity.textContent, flag);
        }
        cell.append(identity);
        if (nativeTeam?.title) identity.title = nativeTeam.title;
        return cell;
      });
      rendered.append(first, ...teams, second, createTableCell({ tag: "td", className: "", label: sourceText(row, [".map .dynamic-map-name-full", ".map"]) }), result);
      body.append(rendered);
    });
    table.append(thead, body);
    scroll.append(table);
    section.append(scroll);
    if (extraRows.length) {
      body.id = "hltv-md3-meetings-rows";
      const label = sourceText(source, [".head-to-head-listing.show-all"]) || "Show all head to heads";
      const more = createButton({ variant: "text", label, className: "md3-result-action md3md-meetings-more" });
      more.setAttribute("aria-controls", body.id);
      more.setAttribute("aria-expanded", "false");
      more.addEventListener("click", () => {
        const expanded = more.ariaExpanded !== "true";
        for (const row of extraRows) row.hidden = !expanded;
        more.setAttribute("aria-expanded", String(expanded));
        more.textContent = expanded ? "Show fewer head to heads" : label;
      });
      section.append(more);
    }
  }
  return section;
}
export {
  buildMatchMeetings
};
