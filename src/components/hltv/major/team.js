import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { safeProfileHref } from "../profile/model.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { buildMajorPanels } from "./schedule.js";
import { buildMajorAttendance, buildMajorProgression } from "./team-overview.js";

function teamMatches(source, panel) {
  for (const group of source.querySelectorAll(".majorPageMatchStageContainer")) {
    const section = createElement("details", "md3-major-history");
    section.open = !group.classList.contains("collapsed");
    section.append(createElement("summary", "", sourceText(group, [".majorPageMatchesStage"]) || "Matches"));
    for (const match of group.querySelectorAll(".majorPageMatchWrap")) {
      const href = match.getAttribute("href") && safeProfileHref(match.getAttribute("href"));
      const row = href ? dataAnchor(href, "md3-major-fixture") : createElement("div", "md3-major-fixture");
      const date = [".majorPageMatchDateBold", ".majorPageMatchDateReg"].map((sel) => sourceText(match, [sel])).join(" ");
      const score = Array.from(match.querySelectorAll(".majorPageMatchCurrentScore"), (el) => el.textContent.trim()).join(" : ");
      row.append(createElement("small", "", date), createElement("span", "", sourceText(match, [".teamOne"])),
        createElement("strong", "", score || sourceText(match, [".majorPageMatchScoreWrap"])), createElement("span", "", sourceText(match, [".teamTwo"])));
      const map = sourceText(match, [".majorPageMatchScoreMap"]);
      const maps = sourceText(match, [".majorPageMatchMapResults"]);
      if (map || maps) row.append(createElement("small", "", [map, maps].filter(Boolean).join(" · ")));
      section.append(row);
    }
    panel.append(section);
  }
}

function teamOverview(source, panel) {
  const roster = createElement("div", "md3-major-roster");
  for (const player of source.querySelectorAll(".majorPageTeamOverviewPlayer")) {
    const card = createElement("div", "md3-major-player");
    appendDataImage(card, sourceImage(player, "img", 160), "md3-major-portrait", "");
    const role = sourceText(player.closest(".majorPageTeamOverviewExtras"), ["h2"]);
    const nick = sourceText(player, [".majorPageTeamOverviewPlayerNick"]);
    card.append(createElement("strong", "", [role, nick].filter(Boolean).join(" · ")), createElement("small", "", sourceText(player, [".majorPageTeamOverviewPlayerName"])));
    roster.append(card);
  }
  panel.append(roster);
  for (const extra of source.querySelectorAll(".majorPageTeamOverviewExtras,.majorPageTeamOverviewVRS")) {
    if (extra.querySelector(".majorPageTeamOverviewPlayer")) continue;
    const overview = extra.matches('.majorPageTeamOverviewVRS') ? buildMajorProgression(extra) : buildMajorAttendance(extra);
    const rendered = overview || renderProfileDataNode(extra, { remaining: 750, images: 48 });
    if (rendered) panel.append(rendered);
  }
}

function buildMajorTeam(source) {
  const tabs = Array.from(source.querySelectorAll("[major-tab-content]"));
  const entries = [];
  for (const tab of source.querySelectorAll("[major-tab]")) {
    const content = tabs.find((item) => item.id === tab.id);
    if (!content) return null;
    const panel = createElement("div", "md3-major-team-panel");
    if (content.querySelector(".majorPageTeamOverviewPlayer")) teamOverview(content, panel);
    else if (content.querySelector(".majorPageMatchStageContainer")) teamMatches(content, panel);
    else if (content.querySelector("a[href]")) return null;
    else panel.append(createElement("p", "md3-major-empty", content.textContent.trim() || "No matches listed"));
    entries.push({ title: tab.textContent.trim(), active: tab.classList.contains("active"), panel });
  }
  if (!entries.length) return null;
  const team = createElement("div", "md3-major-team");
  const info = createElement("div", "md3-major-choices");
  for (const stat of source.querySelectorAll(".majorPageTeamQualificationContainer,.majorPageTeamStats")) {
    info.append(createElement("span", "", stat.textContent.trim()));
  }
  for (const link of source.querySelectorAll(".majorPageTeamLeft a[href]")) {
    const href = safeProfileHref(link.getAttribute("href"));
    if (href) info.append(dataAnchor(href, "", link.getAttribute("aria-label") || link.title || new URL(href).hostname));
  }
  team.append(info, buildMajorPanels("Team", entries));
  return team;
}
export { buildMajorTeam };
