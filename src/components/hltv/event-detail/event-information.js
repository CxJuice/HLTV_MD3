import { buildEventMapPool } from "./event-map-pool.js";
import { createEventSection } from "./event-section.js";
import { createMaterialList } from "../../collections/list.js";
import { createMaterialListItem } from "../../collections/list-item.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { renderEventDataNode } from "./event-data-node.js";
import { buildEventInviteStakes } from "./event-invite-stakes.js";
function appendEventInformation(source, main, side) {
  const info = source.querySelector(".event-two-col");
  if (!info) return;
  const map = buildEventMapPool(info.querySelector(".map-pool"));
  if (map) side.append(map);
  info.querySelectorAll(":scope > .col-6").forEach((column) => {
    let section;
    Array.from(column.children).forEach((block) => {
      if (block.matches(".section-header")) {
        const title = block.querySelector(":scope > span[id]")?.textContent.trim() || block.firstChild?.textContent.trim() || "Event information";
        section = /map pool|VRS invite stakes/i.test(title) ? null : createEventSection(title, "md3ed-info-card");
        return;
      }
      if (!section || block.matches(".map-pool,.vrs-event-stakes")) return;
      if (block.matches(".related-events")) {
        const list = createMaterialList({ className: "md3ed-related-list", label: "Related events" });
        block.querySelectorAll(".related-event a[href]").forEach((linkSource) => {
          const image = sourceImage(linkSource, "img:not(.night-only)", 40) || sourceImage(linkSource, "img", 40);
          const link = createMaterialListItem({
            className: "md3ed-related-event",
            href: linkSource.getAttribute("href"),
            headline: sourceText(linkSource, [".event-name"]) || linkSource.textContent.trim() || image?.alt || "Event",
          });
          const logo = appendDataImage(link, image, "md3ed-related-logo", "");
          if (logo) logo.slot = "start";
          list.append(link);
        });
        if (list.childElementCount) section.append(list);
      } else {
        const rendered = renderEventDataNode(block);
        if (rendered) section.append(rendered);
      }
      if (!section.parentNode && section.childElementCount > 1) side.append(section);
    });
  });
  return buildEventInviteStakes(info.querySelector(".vrs-event-stakes"));
}
export {
  appendEventInformation
};
