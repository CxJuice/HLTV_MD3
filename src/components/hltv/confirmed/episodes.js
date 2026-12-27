import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { buildConfirmedEpisodeCard } from "./episode-card.js";
import { createPillAction } from "../../actions/button.js";
function buildConfirmedEpisodes(source) {
  const sourceGrid = source.querySelector(".vods-grid");
  if (!sourceGrid) return null;
  const sources = Array.from(sourceGrid.children).filter((child) => child.matches("a[href]"));
  const section = createCard({ tag: "section", className: "md3c-card md3c-episodes", label: void 0 });
  const header = createElement("header", "md3c-section-header");
  const heading = createElement("h2", "md3c-section-title", "Episodes");
  heading.id = "hltv-md3-confirmed-episodes-title";
  const count = createElement("output", "md3c-episode-count");
  header.append(heading, count);
  const grid = createElement("div", "md3c-episode-grid");
  grid.setAttribute("aria-labelledby", heading.id);
  const batchSize = 24;
  let cursor = 0;
  const appendBatch = (event) => {
    const fragment = document.createDocumentFragment();
    const limit = Math.min(sources.length, cursor + batchSize);
    while (cursor < limit) {
      const card = buildConfirmedEpisodeCard(sources[cursor++]);
      if (card) fragment.append(card);
    }
    const first = fragment.firstElementChild;
    grid.append(fragment);
    count.textContent = cursor + " / " + sources.length;
    if (event?.detail === 0 && first) {
      const target = first.matches("a[href]") ? first : first.querySelector("a[href],button,md-filled-tonal-button") || first;
      if (target === first && !first.matches("a[href]")) first.tabIndex = -1;
      target.focus();
    }
    more.textContent = cursor < sources.length ? "Show more episodes (" + (sources.length - cursor) + ")" : "All episodes loaded";
    more.disabled = cursor >= sources.length;
    more.hidden = cursor >= sources.length;
  };
  const more = createPillAction({ label: "Show more episodes", className: "md3c-more", primary: false, compact: false });
  more.type = "button";
  more.addEventListener("click", appendBatch);
  appendBatch();
  section.append(header, grid);
  if (cursor < sources.length) section.append(more);
  return section;
}
export {
  buildConfirmedEpisodes
};
