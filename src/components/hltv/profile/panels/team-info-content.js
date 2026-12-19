import { createElement } from "../../../foundation/element.js";
import { createCard } from "../../../containment/card.js";
import { renderProfileDataNode } from "../data-node.js";
import { buildProfileTeamRankingDevelopment } from "../team-ranking-development.js";
import { buildTeamBriefing } from "../team-briefing.js";
import { buildProfileStickers } from "../team-stickers.js";
import { buildTeamPhotos } from "../team-photos.js";
import { buildTeamFaq } from "../team-faq.js";
import { decorateTeamInfoPanel } from "./team-info-panel.js";
import { createStatus } from "../../../communication/status.js";
import { buildProfileLiveMatch } from "../live-match.js";

function buildTeamInfoPanel(sourcePanel) {
  const content = createElement("div", "md3p-panel-grid md3p-panel-team-info");
  let section = null;
  for (const source of sourcePanel.children) {
    if (source.matches("script,style,.section-spacer,.hidden,[hidden],.gtSmartphone-only") || !source.textContent.trim() && !source.querySelector("img,canvas,[data-chartjs-config]")) continue;
    if (source.matches(".brainbriefing")) {
      content.append(buildTeamBriefing(source));
      section = null;
      continue;
    }
    const liveSource = source.matches('.currently-playing-wrapper') ? source : source.querySelector('.currently-playing-wrapper');
    const liveMatch = liveSource ? buildProfileLiveMatch(liveSource) : null;
    if (liveMatch) {
      content.append(liveMatch);
      section = null;
      continue;
    }
    const heading = source.matches("h1,h2,h3,.standard-headline,.headline") ? source : source.querySelector(".profile-section-header h2,:scope > h2,:scope > h3");
    const title = heading?.textContent.trim() || "";
    const ranking = source.querySelector(".core-chart-container,.team-chart-container");
    const stickers = source.matches(".major-stickers") ? source : source.querySelector(".major-stickers");
    if (stickers) {
      content.append(buildProfileStickers(stickers));
      section = null;
      continue;
    }
    if (source.matches(".team-gallery,.gallery-grid") || source.querySelector(".team-gallery,.gallery-grid")) {
      // Legacy pages place the heading immediately before the gallery.
      if (!title && section?.childElementCount === 1) { section.remove(); }
      content.append(buildTeamPhotos(source, title || section?.querySelector(".md3p-data-heading")?.textContent));
      section = null;
      continue;
    }
    if (source.matches("details.faq-container") || source.querySelector("details.faq-container")) {
      const faqTitle = title || section?.querySelector(".md3p-data-heading")?.textContent || "FAQ";
      if (!title && section?.childElementCount === 1) section.remove();
      content.append(buildTeamFaq(source, faqTitle));
      section = null;
      continue;
    }
    if (source.matches(".profile-section") || heading || !section) {
      section = createCard({ className: "md3p-data-card md3p-data-card-wide" });
      if (title) section.append(createElement("h3", "md3p-data-heading", title));
      content.append(section);
    }
    const budget = { remaining: 2400, images: 128 };
    if (ranking) {
      const chart = buildProfileTeamRankingDevelopment(source, budget);
      if (chart) section.append(chart);
      section = null;
      continue;
    }
    if (source === heading) continue;
    // Every semantic section receives its own budget. Unknown sections keep
    // the generic renderer instead of disappearing when HLTV adds content.
    const body = source.matches(".profile-section") ? Array.from(source.children).filter((node) => node !== heading && !node.matches(".profile-section-header")) : [source];
    body.forEach((node) => {
      const rendered = renderProfileDataNode(node, budget);
      if (rendered) section.append(rendered);
    });
  }
  decorateTeamInfoPanel({ sourcePanel, content });
  if (!content.childElementCount) content.append(createStatus({ tag: "p", className: "md3p-empty", label: "No data available for this section.", kind: "status" }));
  return content;
}
export { buildTeamInfoPanel };
