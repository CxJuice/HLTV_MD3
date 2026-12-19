import { createElement } from "../../foundation/element.js";
import { createCard } from "../../containment/card.js";
import { createPillAction } from "../../actions/button.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { sourceImage } from "../../../data/source.js";
import { isHiddenThemeVariant, safeProfileHref } from "./model.js";

// Briefing prose is inline content; native match widgets can be much deeper
// than the generic document renderer's recursion limit.
function appendBriefingInline(target, source) {
  for (const node of source.childNodes) {
    if (node.nodeType === Node.TEXT_NODE) {
      target.append(document.createTextNode(node.nodeValue));
      continue;
    }
    if (!(node instanceof Element) || node.matches(".brainbriefing-matchcard,[hidden],.hidden,script,style") || isHiddenThemeVariant(node)) continue;
    if (node.matches("img")) {
      appendDataImage(target, sourceImage(node), "md3p-briefing-inline-logo", "");
    } else if (node.matches("a[href]")) {
      const link = dataAnchor(safeProfileHref(node.getAttribute("href")), "md3p-briefing-mention");
      appendBriefingInline(link, node);
      target.append(link);
    } else if (node.matches("br")) target.append(createElement("br"));
    else appendBriefingInline(target, node);
  }
}

function buildBriefingMatch(source) {
  const sourceHref = source.querySelector(".match-info[href],.match-top[href],.match-teams[href]")?.getAttribute("href");
  const href = sourceHref ? safeProfileHref(sourceHref) : "";
  if (!href) return null;
  const match = dataAnchor(href, "md3p-briefing-match");
  const event = source.querySelector(".match-event");
  const meta = createElement("span", "md3p-briefing-match-meta");
  appendDataImage(meta, sourceImage(event, "img:not(.night-only)"), "md3p-briefing-inline-logo", "");
  meta.append(document.createTextNode([event?.textContent.trim(), source.querySelector(".match-time")?.textContent.trim(), source.querySelector(".match-meta")?.textContent.trim()].filter(Boolean).join(" · ")));
  match.append(meta);
  const scores = source.querySelectorAll(".match-team-livescore .match-team");
  source.querySelectorAll(".match-teams .match-team").forEach((team, index) => {
    const row = createElement("span", "md3p-briefing-match-team");
    appendDataImage(row, sourceImage(team, "img:not(.night-only)"), "md3p-briefing-inline-logo", "");
    row.append(createElement("span", "", team.querySelector(".match-teamname")?.textContent.trim() || "TBD"));
    if (scores[index]?.textContent.trim()) row.append(createElement("strong", "md3p-briefing-match-score", scores[index].textContent.trim()));
    match.append(row);
  });
  return match;
}

function buildTeamBriefing(source) {
  const card = createCard({ className: "md3p-data-card md3p-data-card-wide md3p-team-briefing" });
  const header = createElement("div", "md3p-team-info-toolbar");
  const title = createElement("div", "md3p-briefing-heading");
  title.append(createElement("h3", "md3p-data-heading", "Briefing"));
  const generated = [source.querySelector(".brainbriefing-badge")?.textContent, source.querySelector(".brainbriefing-generated")?.textContent].filter(Boolean).join(" · ");
  if (generated) title.append(createElement("span", "md3p-data-subheading", generated));
  const body = createElement("div", "md3p-briefing-body");
  body.id = "hltv-md3-team-briefing-body";
  const toggle = createPillAction({ label: "Hide briefing", ariaLabel: "Show or hide the briefing" });
  toggle.setAttribute("aria-controls", body.id);
  toggle.setAttribute("aria-expanded", "true");
  toggle.addEventListener("click", () => {
    body.hidden = !body.hidden;
    toggle.setAttribute("aria-expanded", String(!body.hidden));
    toggle.textContent = body.hidden ? "Show briefing" : "Hide briefing";
  });
  header.append(title, toggle);
  const blocks = source.querySelectorAll(".brainbriefing-block");
  for (const block of blocks.length ? blocks : [source]) {
    const group = createElement("div", "md3p-briefing-block");
    const heading = block.querySelector(".brainbriefing-block-heading");
    if (heading) {
      const label = createElement("h4", "md3p-briefing-block-title");
      const raw = heading.getAttribute("href");
      const href = raw && safeProfileHref(raw);
      const target = href ? dataAnchor(href, "md3p-briefing-mention") : label;
      appendBriefingInline(target, heading);
      if (href) label.append(target);
      group.append(label);
    }
    const items = block.querySelectorAll(".brainbriefing-item");
    for (const item of items.length ? items : [block.querySelector(".brainbriefing-body") || block]) {
      const prose = createElement("p", "md3p-briefing-prose");
      appendBriefingInline(prose, item);
      if (prose.textContent.trim()) group.append(prose);
      item.querySelectorAll(".brainbriefing-matchcard").forEach((widget) => {
        const match = buildBriefingMatch(widget);
        if (match) group.append(match);
        // Secondary destinations must stay outside the full-card match link.
        for (const action of widget.querySelectorAll(".match-btn[href]")) {
          const raw = action.getAttribute("href");
          const href = raw && safeProfileHref(raw);
          const text = action.title || action.getAttribute("aria-label") || action.textContent.trim()
            || (action.matches(".match-analytics-btn") ? "Match analysis" : "");
          if (href && text && href !== match?.href) group.append(dataAnchor(href, "md3p-briefing-action", text));
        }
      });
    }
    body.append(group);
  }
  card.append(header, body);
  return card;
}
export { buildTeamBriefing };
