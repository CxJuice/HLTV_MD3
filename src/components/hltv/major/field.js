import { createElement } from "../../foundation/element.js";
import { createNativeButton } from "../../actions/native-button.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";
import { renderProfileDataNode } from "../profile/data-node.js";
import { buildMajorPanels } from "./schedule.js";

function teamGrid(source) {
  const panel = createElement("div", "md3-major-field");
  const toggle = createNativeButton({ className: "md3-major-selector", label: "Expand all lineups" });
  toggle.setAttribute("aria-expanded", "false");
  const lineups = [];
  toggle.addEventListener("click", () => {
    const expand = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(expand));
    toggle.textContent = expand ? "Collapse all lineups" : "Expand all lineups";
    for (const list of lineups) list.hidden = !expand;
  });
  for (const item of source.children) {
    if (!item.matches(".teamBox")) {
      if (item.textContent.trim()) panel.append(createElement("h3", "", item.textContent.trim()));
      continue;
    }
    const href = safeProfileHref(item.getAttribute("href"));
    const team = href ? dataAnchor(href, "md3-major-entrant", "") : createElement("div", "md3-major-entrant");
    const logo = sourceImage(item, ".teamBoxFront img", 64);
    if (logo) appendDataImage(team, logo, "md3-major-emblem", "");
    team.append(createElement("strong", "", sourceText(item, [".teamBoxTeamname"]) || logo?.alt || "TBD"));
    const stage = sourceText(item, [".teamBoxQualified"]);
    if (stage) team.append(createElement("small", "", stage));
    const players = Array.from(item.querySelectorAll(".teamBoxPlayer"), el => el.textContent.trim()).filter(Boolean);
    if (players.length) {
      const list = createElement("span", "md3-major-entrant-lineup", players.join(" · "));
      list.hidden = true;
      lineups.push(list);
      team.append(list);
    }
    panel.append(team);
  }
  if (lineups.length) panel.prepend(toggle);
  return panel;
}

export function buildMajorField(source) {
  const field = createElement("div", "md3-major-regions");
  for (const section of source.querySelectorAll(":scope > .teamsGrid")) {
    const grid = section.querySelector(".teamsGridContainer");
    if (!grid) return null;
    const region = section.querySelector(".majorRmrHeader")?.cloneNode(true);
    region?.querySelector(".show-lineups")?.remove();
    if (region) field.append(createElement("h2", "md3-major-card-title", region.textContent.trim()));
    const tabs = Array.from(section.querySelectorAll(".majorTab"));
    const entries = Array.from(section.querySelectorAll(".majorTabSection"), (node, index) => {
      if (node === grid) return { title: tabs[index]?.textContent.trim() || "Teams attending", panel: teamGrid(node) };
      const panel = createElement("div", "md3-major-standing");
      for (const child of node.children) {
        const copy = child.cloneNode(true);
        const content = renderProfileDataNode(copy, { remaining: 3000, images: 256 });
        if (content) panel.append(content);
      }
      if (!panel.textContent.trim()) {
        const original = new URL(window.location.href);
        original.searchParams.set("hltv-md3-source", "1");
        panel.append(dataAnchor(original.href, "md3-major-card-action", "Open source page"));
      }
      return { title: tabs[index]?.textContent.trim() || node.id, panel };
    });
    if (!entries.length) field.append(teamGrid(grid));
    else field.append(entries.length > 1 ? buildMajorPanels("Event stages", entries) : entries[0].panel);
    const text = section.querySelector(".majorTimelineText");
    const info = text && renderProfileDataNode(text, { remaining: 3000, images: 128 });
    if (info) field.append(info);
  }
  return field.childElementCount ? field : null;
}
