import { createEventSection } from "./event-section.js";
import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
function buildEventInviteStakes(source) {
  if (!source) return null;
  const section = createEventSection("VRS invite stakes", "md3ed-stakes-section");
  section.append(createElement("p", "md3ed-chart-caption", "Invite chances from HLTV’s simulation, depending on the team’s finish at this event."));
  const grid = createElement("div", "md3ed-stakes-grid");
  source.querySelectorAll(".vrs-event-stakes-card").forEach((cardSource) => {
    const figure = createElement("figure", "md3ed-stakes-chart");
    const sourceHeader = cardSource.querySelector(".vrs-event-stakes-card-header");
    const caption = createElement("figcaption", "");
    const link = dataAnchor(sourceHeader?.getAttribute("href"), "md3ed-stakes-event");
    const image = sourceImage(sourceHeader, "img", 40);
    if (image) appendDataImage(link, image, "md3ed-related-logo", "");
    link.append(createElement("h3", "", sourceText(sourceHeader, [".vrs-event-stakes-card-name"])));
    caption.append(link);
    const legend = createElement("div", "md3ed-stakes-legend");
    const labels = [sourceText(cardSource, [".vrs-event-stakes-head .vrs-event-stakes-with"]) || "Top 4", sourceText(cardSource, [".vrs-event-stakes-head .vrs-event-stakes-without"]) || "Else"];
    labels.forEach((label, index) => legend.append(createElement("span", index ? "is-else" : "is-top", label)));
    const plot = createElement("div", "md3ed-stakes-plot");
    plot.setAttribute("role", "list");
    cardSource.querySelectorAll(".vrs-event-stakes-team").forEach((teamSource) => {
      const row = createElement("div", "md3ed-stakes-row");
      row.setAttribute("role", "listitem");
      const team = dataAnchor(teamSource.getAttribute("href"), "md3ed-stakes-team");
      const logo = sourceImage(teamSource, "img", 32);
      if (logo) appendDataImage(team, logo, "md3ed-flow-logo", "");
      team.append(createElement("span", "", sourceText(teamSource, [".vrs-event-stakes-name"])));
      const bars = createElement("div", "md3ed-stakes-bars");
      [".vrs-event-stakes-with", ".vrs-event-stakes-without"].forEach((selector, index) => {
        const text = sourceText(teamSource, [selector]);
        const amount = Number.parseFloat(text.replace(/[^\d.]/g, ""));
        const bar = createElement("div", `md3ed-stakes-bar ${index ? "is-else" : "is-top"}`);
        bar.setAttribute("aria-label", `${labels[index]}: ${text}`);
        const track = createElement("span", "md3ed-stakes-track");
        const fill = createElement("span", "md3ed-stakes-fill");
        fill.style.width = `${Number.isFinite(amount) ? Math.max(0, Math.min(100, amount)) : 0}%`;
        track.append(fill);
        bar.append(track, createElement("span", "md3ed-stakes-value", text));
        bars.append(bar);
      });
      row.append(team, bars);
      plot.append(row);
    });
    const scale = createElement("div", "md3ed-stakes-scale");
    ["0%", "50%", "100%"].forEach((text) => scale.append(createElement("span", "", text)));
    figure.append(caption, legend, plot, scale);
    const note = sourceText(cardSource, [".vrs-event-stakes-note"]);
    if (note) figure.append(createElement("p", "md3ed-chart-caption", note));
    grid.append(figure);
  });
  if (!grid.childElementCount) return null;
  section.append(grid);
  const more = sourceText(source, [".vrs-event-stakes-more"]);
  if (more) section.append(createElement("p", "md3ed-chart-caption", more));
  return section;
}
export {
  buildEventInviteStakes
};
