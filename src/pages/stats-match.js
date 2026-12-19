import { installResultComponentStyles } from "../components/styles/result.js";
import { installResultDataDesignStyles } from "../components/hltv/stats-match/styles.js";
import { rebuildStatsMatchSubview } from "../components/hltv/stats-match/rebuild-stats-match-subview.js";
import { createElement } from "../components/foundation/element.js";
import { nodeText } from "../components/foundation/text.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceText, sourceImage } from "../data/source.js";
import { appendDataImage } from "../components/media/image.js";
import { createButton } from "../components/actions/button.js";
import { buildResultViewLinks } from "../components/hltv/stats-match/result-view-links.js";
import { buildResultMapLinks } from "../components/hltv/stats-match/result-map-links.js";
import { buildResultOverviewContent } from "../components/hltv/stats-match/result-overview-content.js";
import { buildResultStatsControls } from "../components/hltv/stats-match/result-stats-controls.js";
import { decorateResultHeader } from "../components/hltv/stats-match/decorate-result-header.js";
import { installResultViewTabs } from "../components/hltv/stats-match/result-view-tabs.js";
import { isStatsMatchRoute } from "../core/routes.js";
function rebuildStatsMatchPage() {
  const source = document.querySelector(".contentCol .stats-match");
  const columns = source?.closest(".colCon");
  if (!source || !columns || document.getElementById("hltv-md3-match-stats-root")) return;
  installResultComponentStyles();
  installResultDataDesignStyles();
  if (!source.querySelector(".match-info-box")) {
    rebuildStatsMatchSubview(source, columns);
    return;
  }
  const root = createElement("main");
  root.id = "hltv-md3-match-stats-root";
  const info = source.querySelector(".match-info-box");
  const hero = createElement("header", "md3ms-card md3ms-hero");
  const teamSources = [".team-left", ".team-right"].map((selector) => info?.querySelector(selector));
  const teamLinks = teamSources.map((team) => team?.querySelector("a[href]"));
  const names = teamLinks.map(nodeText);
  const event = info?.querySelector(":scope > a[href]");
  if (event) hero.append(dataAnchor(event.getAttribute("href"), "", nodeText(event)));
  hero.append(createElement("h1", "", names.join(" vs. ")), createElement("p", "md3ms-muted", sourceText(info, ["[data-unix]"])));
  const scoreline = createElement("div", "md3ms-scoreline");
  const teams = teamSources.map((team, index) => {
    const item = dataAnchor(teamLinks[index]?.getAttribute("href"), "md3ms-team");
    const logo = sourceImage(team, ".team-logo:not(.night-only)", 100) || sourceImage(team, ".team-logo", 100);
    if (logo) appendDataImage(item, logo, "md3ms-team-logo", "");
    item.append(createElement("span", "", names[index]));
    return item;
  });
  const scores = teamSources.map((team) => sourceText(team, [".bold"]));
  scoreline.append(teams[0], createElement("strong", "md3ms-score", scores.join(" : ")), teams[1]);
  hero.append(scoreline);
  const pageLink = source.querySelector(".match-page-link");
  if (pageLink) hero.append(createButton({ variant: "text", label: "Match page", className: "md3-result-action ", onClick: null, href: pageLink.getAttribute("href") }));
  root.append(hero, buildResultViewLinks(source), buildResultMapLinks(source));
  root.append(...Array.from(buildResultOverviewContent(source).children));
  const controls = buildResultStatsControls(columns);
  if (controls) root.append(controls);
  decorateResultHeader(root);
  installResultViewTabs(root, source);
  columns.classList.add("md3ms-mounted");
  columns.append(root);
}
export {
  isStatsMatchRoute,
  rebuildStatsMatchPage
};
