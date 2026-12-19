import { sourceText, sourceImage, sourceRowData, sourceHref } from "../../../data/source.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { buildGenericPlayerOfWeek } from "../profile/generic-player-of-week.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { buildGenericColumnContent } from "../generic/column-content.js";
function buildVrsRelatedWidget(source) {
  if (!source) return null;
  const playerSource = source.querySelector("a.playerOfTheWeekContainer");
  const heading = playerSource ? "Player of the week" : sourceText(source, [":scope > h1", "h1"]) || "HLTV information";
  const card = createCard({ tag: "section", className: "md3v-side-card", label: void 0 });
  const header = createElement("header", "md3v-side-header");
  header.append(createElement("h2", "md3v-side-title", heading));
  card.append(header);
  if (playerSource) {
    const player = buildGenericPlayerOfWeek(playerSource);
    if (player) card.append(player);
    return player ? card : null;
  }
  const rankingRows = Array.from(source.querySelectorAll(".col-box-con .col-box.rank")).slice(0, 5);
  if (/ranking/i.test(heading) && rankingRows.length) {
    const list = createElement("div", "md3v-side-list md3v-ranking-list");
    rankingRows.forEach((item) => {
      const team = item.querySelector('a[href*="/team/"]');
      const name = sourceText(item, ['a[href*="/team/"]']);
      if (!team || !name) return;
      const row = dataAnchor(team.getAttribute("href"), "md3v-ranking-row");
      row.append(createElement("span", "md3v-ranking-position", sourceText(item, [".rankNum"])));
      const logo = sourceImage(item, ".teamImg.day-only, .teamImg:not(.night-only), img:not(.night-only)", 64);
      if (logo) appendDataImage(row, logo, "md3v-ranking-logo", name);
      row.append(createElement("span", "md3v-ranking-name", name));
      list.append(row);
    });
    if (list.childElementCount) card.append(list);
    return list.childElementCount ? card : null;
  }
  const events = Array.from(source.querySelectorAll(".col-box-con > .event")).slice(0, 5);
  if (/^events?$/i.test(heading) && events.length) {
    const list = createElement("div", "md3v-side-list");
    events.forEach((item) => {
      const data = sourceRowData(item, {
        imageSelector: ".eventlogo.day-only, .event-logo, img:not(.night-only)",
        imageWidth: 64,
        titleSelectors: [".eventname", ".event-name", ".event-title", ".event-name-short", ".event-title-short"],
        metaSelectors: [".days-left", ".event-countdown", ".event-date", ".date", ".live"]
      });
      const anchor = item.matches("a[href]") ? item : item.querySelector("a[href]");
      if (!data.href && anchor) data.href = anchor.getAttribute("href") || "";
      if (!data.title) data.title = anchor?.textContent?.replace(/\s+/g, " ").trim() || "";
      if (!data.title || !data.href) return;
      const row = dataAnchor(data.href, "md3v-event-row");
      if (data.image) appendDataImage(row, data.image, "md3v-event-logo", data.title);
      const copy = createElement("span", "md3v-side-copy");
      copy.append(createElement("strong", "", data.title));
      if (data.meta) copy.append(createElement("span", "", data.meta));
      row.append(copy);
      list.append(row);
    });
    if (list.childElementCount) card.append(list);
    return list.childElementCount ? card : null;
  }
  const fplRows = Array.from(source.querySelectorAll(".fpl-player")).slice(0, 5);
  if (/fpl ranking/i.test(heading) && fplRows.length) {
    const list = createElement("div", "md3v-side-list");
    fplRows.forEach((item) => {
      const href = item.getAttribute("href") || "";
      const name = sourceText(item, [".text-ellipsis"]);
      if (!href || !name) return;
      const row = dataAnchor(href, "md3v-fpl-row");
      row.append(createElement("span", "md3v-ranking-position", sourceText(item, [".fpl-rank"])));
      const avatar = sourceImage(item, ".fpl-avatar", 56);
      if (avatar) appendDataImage(row, avatar, "md3v-fpl-avatar", name);
      row.append(createElement("strong", "md3v-fpl-name", name));
      list.append(row);
    });
    if (list.childElementCount) card.append(list);
    return list.childElementCount ? card : null;
  }
  const gallerySource = source.querySelector(".col-box-con > .col-box");
  if (/galleries/i.test(heading) && gallerySource) {
    const image = sourceImage(gallerySource, ".thumb, picture img, img", 280);
    const anchors = Array.from(gallerySource.querySelectorAll("a[href]"));
    const imageAnchor = anchors.find((anchor) => anchor.querySelector("img"));
    const titleAnchor = anchors.find((anchor) => !anchor.querySelector("img")) || imageAnchor;
    const title = titleAnchor?.textContent?.replace(/\s+/g, " ").trim() || image?.alt || "Latest gallery";
    const albumHref = titleAnchor?.getAttribute("href") || imageAnchor?.getAttribute("href") || sourceHref(gallerySource);
    if (image && albumHref) {
      const link = dataAnchor(albumHref, "md3v-gallery-link");
      appendDataImage(link, image, "md3v-gallery-image", "");
      card.append(link, dataAnchor(albumHref, "md3v-gallery-title", title));
      return card;
    }
  }
  const fallback = buildGenericColumnContent(source, { className: "is-sidebar-widget", title: heading, aside: true });
  if (fallback) card.append(fallback);
  return card.childElementCount > 1 ? card : null;
}
export {
  buildVrsRelatedWidget
};
