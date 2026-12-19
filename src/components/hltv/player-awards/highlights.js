import { appendPlayerPortrait } from "../../media/portrait-placeholder.js";
import { placementLabel } from "../placement.js";
import { createNativeButton } from "../../actions/native-button.js";
import { createElement } from "../../foundation/element.js";
import { nodeText } from "../../foundation/text.js";
import { createCard } from "../../containment/card.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { safeProfileHref } from "../profile/model.js";

export function buildAwardDescription(source) {
  const copy = source.querySelector(".explainer-box")?.cloneNode(true);
  if (!copy) return null;
  // The native heading and the first text node have no intervening whitespace.
  copy.querySelectorAll("h1, h2, h3").forEach(heading => heading.remove());
  copy.querySelectorAll("br, p").forEach(node => node.after("\n"));
  const paragraphs = copy.textContent.trim().replace(/^Exceptionally Valuable Players\s*/i, "")
    .split(/\n+/).map(line => line.replace(/\s+/g, " ").trim()).filter(Boolean);
  if (!paragraphs.length) return null;
  const description = createElement("div", "md3aw-description");
  const first = paragraphs.shift();
  const end = first.search(/[.!?]\s/);
  const intro = end < 0 ? first : first.slice(0, end + 1);
  const rest = first.slice(intro.length);
  const paragraph = createElement("p", "", intro);
  if (rest) paragraph.append(createElement("span", "md3aw-extra", rest));
  description.append(paragraph);
  for (const text of paragraphs) description.append(createElement("p", "md3aw-extra", text));
  if (rest || paragraphs.length) {
    const toggle = createNativeButton({ className: "md3aw-about-toggle", label: "Read more" });
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const expanded = description.classList.toggle("is-expanded");
      toggle.setAttribute("aria-expanded", String(expanded));
      toggle.textContent = expanded ? "Show less" : "Read more";
    });
    description.append(toggle);
  }
  return description;
}

function linkedText(link, className, label = nodeText(link)) {
  const href = link && safeProfileHref(link.getAttribute("href"));
  return href ? dataAnchor(href, className, label) : createElement("span", className, label);
}

function buildAwardCard(summary, portraits) {
  const title = sourceText(summary, ["h3"]) || "Award highlights";
  const rows = Array.from(summary.querySelectorAll(".most-top-x-right .most-top-x-row"), row => ({
    player: row.querySelector('a.player-link[href], a[href*="/player/"]'),
    event: row.querySelector('a.event-link[href], a[href*="/events/"]'),
    value: sourceText(row, [".most-top-x-value"])
  })).filter(row => row.player);
  if (!rows.length) return null;
  const card = createCard({ tag: "section", className: "md3aw-summary-card" });
  card.append(createElement("h2", "md3aw-summary-title", title));
  const event = rows[0].event;
  const oneEvent = event && rows.every(row => row.event?.href === event.href);
  const logo = sourceImage(summary, ".top-x-card-event-logo", 128);
  if (oneEvent) {
    const feature = linkedText(event, "md3aw-feature md3aw-event-feature", "");
    if (logo) appendDataImage(feature, logo, "md3aw-event-icon", "");
    feature.append(createElement("strong", "", logo?.alt || nodeText(event)));
    card.append(feature);
  }
  const list = createElement("div", "md3aw-summary-list");
  if (oneEvent) list.classList.add("md3aw-recipients");
  rows.forEach(({ player, event, value }, index) => {
    const name = linkedText(player, "md3aw-player-name");
    const item = createElement("div", "md3aw-summary-row");
    if (event && !oneEvent) {
      item.classList.add("is-latest");
      const eventLink = linkedText(event, "md3aw-event-link");
      if (!index && logo) {
        const icon = appendDataImage(eventLink, logo, "md3aw-event-icon", "");
        if (icon) eventLink.prepend(icon);
      }
      item.append(eventLink);
    } else {
      if (!oneEvent) {
        const rank = createElement("span", "md3aw-rank");
        rank.append(placementLabel(index + 1));
        item.append(rank);
      } else item.classList.add("is-recipient");
      const portrait = portraits.get(player.href);
      const avatar = appendPlayerPortrait(name, sourceImage(portrait, null, 64), "md3aw-avatar");
      name.prepend(avatar);
    }
    item.append(name);
    if (value) item.append(createElement("span", "md3aw-value", value));
    list.append(item);
  });
  if (list.childElementCount) card.append(list);
  return card;
}

export function buildAwardHighlights(source, isEvp) {
  const grid = createElement("section", "md3aw-summary-grid");
  grid.setAttribute("aria-label", isEvp ? "EVP highlights" : "MVP highlights");
  const portraits = new Map();
  for (const link of source.querySelectorAll(".multiple-appearances-table-wrapper :is(.table-evp-player,.table-mvp-player) td:first-child .player-link[href]")) {
    const image = link.closest("td").querySelector("img");
    if (image) portraits.set(link.href, image);
  }
  for (const summary of source.querySelectorAll(".most-top-x-wrapper")) {
    const card = buildAwardCard(summary, portraits);
    if (card) grid.append(card);
  }
  return grid.childElementCount ? grid : null;
}
