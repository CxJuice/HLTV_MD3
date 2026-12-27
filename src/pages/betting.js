import { createPageRoot } from "../layout/page-root.js";
import { sourceText } from "../data/source.js";
import { installBettingAnalyticsStyles } from "../components/hltv/betting/styles.js";
import { createElement } from "../components/foundation/element.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { createCard } from "../components/containment/card.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createPillAction } from "../components/actions/button.js";
import { buildBettingAnalyticsMatch } from "../components/hltv/betting/analytics-match.js";
import { buildGenericColumnContent } from "../components/hltv/generic/column-content.js";
function rebuildBettingAnalyticsPage() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .bc-betting-site") || document.querySelector(".bc-betting-site");
  const container = source?.querySelector(".bc-analytics-insights-container");
  if (!columns || !source || !container || document.getElementById("hltv-md3-betting-root")) return;
  const articleSource = source.querySelector(".bc-betting-site-text");
  const title = sourceText(articleSource, ["h1"]) || document.title.replace(/\s*\|\s*HLTV\.org$/i, "").trim();
  const matchGroups = Array.from(container.querySelectorAll(":scope > .bc-analytics-insights")).map((match) => ({
    match,
    teams: [
      match.querySelector(".bc-analytics-insights-team.team1"),
      match.querySelector(".bc-analytics-insights-team.team2")
    ]
  }));
  if (!matchGroups.length) return;
  installBettingAnalyticsStyles();
  const root = createPageRoot("betting", "md3b-root", title || "CS2 betting analytics", normalizeRoutePath(location.pathname));
  const complianceSource = source.querySelector(".bc-header-compliance .bc-compliance");
  if (complianceSource) {
    const compliance = createCard({ tag: "section", className: "md3b-card md3b-compliance", label: void 0 });
    const message = createElement("span", "", complianceSource.textContent.replace(/\s+/g, " ").trim());
    compliance.append(message);
    const readMore = complianceSource.querySelector("a[href]");
    const href = safeProfileHref(readMore?.getAttribute("href"));
    if (href) compliance.append(dataAnchor(href, "md3b-action", readMore.textContent.replace(/\s+/g, " ").trim() || "Read more"));
    root.append(compliance);
  }
  root.append(createElement("h1", "md3b-heading", title));
  const matchGrid = createElement("section", "md3b-match-grid");
  matchGrid.setAttribute("aria-label", matchGroups.length + " upcoming match analyses");
  const moreMatches = createPillAction({ label: "Show more match analyses", className: "md3x-more-button md3b-more", primary: false, compact: false });
  moreMatches.type = "button";
  const count = createElement("output", "md3b-match-count");
  const batchSize = 12;
  let cursor = 0;
  const appendMatchBatch = (event) => {
    const fragment = document.createDocumentFragment();
    const limit = Math.min(matchGroups.length, cursor + batchSize);
    while (cursor < limit) {
      const group = matchGroups[cursor++];
      const card = buildBettingAnalyticsMatch(group.match, group.teams);
      if (card) fragment.append(card);
    }
    const first = fragment.firstElementChild;
    matchGrid.append(fragment);
    count.textContent = cursor + " / " + matchGroups.length;
    if (event?.detail === 0 && first) {
      const target = first.matches("a[href]") ? first : first.querySelector("a[href],button,md-filled-tonal-button") || first;
      if (target === first && !first.matches("a[href]")) first.tabIndex = -1;
      target.focus();
    }
    moreMatches.textContent = cursor < matchGroups.length ? "Show more match analyses (" + (matchGroups.length - cursor) + ")" : "All match analyses loaded";
    moreMatches.hidden = cursor >= matchGroups.length;
    moreMatches.disabled = cursor >= matchGroups.length;
  };
  moreMatches.addEventListener("click", appendMatchBatch);
  appendMatchBatch();
  root.append(matchGrid);
  if (cursor < matchGroups.length) root.append(count, moreMatches);
  if (articleSource) {
    const article = buildGenericColumnContent(articleSource, { title });
    if (article) {
      const articleCard = createCard({ tag: "section", className: "md3b-card md3b-article", label: void 0 });
      articleCard.setAttribute("aria-label", "Betting guides and responsible play information");
      articleCard.append(article);
      root.append(articleCard);
    }
  }
  columns.classList.add("md3-betting-mounted");
  columns.append(root);
}
export {
  rebuildBettingAnalyticsPage
};
