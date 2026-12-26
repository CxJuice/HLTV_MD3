import { createPageRoot, createPageLayout } from "../layout/page-root.js";
import { mountMobileFilters } from "../components/selection/filters.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { installProspectsStyles } from "../components/hltv/prospects/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { createActionLink } from "../components/actions/button.js";
import { nodeText } from "../components/foundation/text.js";
import { createProspectRanking, appendMissedProspects } from "../components/hltv/prospects/ranking.js";
import { appendCountryFilter, appendEditions, appendSpotlights } from "../components/hltv/prospects/sidebar.js";

function createHeader(source) {
  const sourceTitle = sourceText(source, [".prospects-header-text"]) || document.title;
  const title = sourceTitle.replace(/^HLTV\s+/i, "").trim();
  const articleSource = source.querySelector(".prospects-article[href]");
  const articleHref = articleSource ? safeProfileHref(articleSource.getAttribute("href")) : "";
  const header = createElement("header", "md3pros-hero");
  const headerCopy = createElement("div", "md3pros-hero-copy");
  headerCopy.append(createElement("h1", "md3pros-title", title));
  const headerActions = createElement("div", "md3pros-hero-actions");
  const pagination = source.querySelector(".prospects-prev-next");
  const previous = pagination?.querySelector("a.pagination-prev[href]:not(.inactive)");
  const next = pagination?.querySelector("a.pagination-next[href]:not(.inactive)");
  if (previous) headerActions.append(createActionLink(safeProfileHref(previous.getAttribute("href")), "md3pros-action is-outlined", "Previous edition", { primary: true, compact: false }));
  if (next) headerActions.append(createActionLink(safeProfileHref(next.getAttribute("href")), "md3pros-action is-outlined", "Next edition", { primary: true, compact: false }));
  if (articleHref) headerActions.append(createActionLink(articleHref, "md3pros-action", "Read the analysis", { primary: true, compact: false }));
  header.append(headerCopy);
  if (headerActions.childElementCount) header.append(headerActions);
  return header;
}

function appendExplainer(main, explainerSource) {
  if (!explainerSource) return;
  const explainer = createElement("section", "md3pros-section md3pros-explainer");
  explainer.append(createElement("h2", "md3pros-section-title", sourceText(explainerSource, ["h2"]) || "About the ranking"));
  explainerSource.querySelectorAll("p").forEach((paragraph) => {
    const text = nodeText(paragraph);
    if (text) explainer.append(createElement("p", "md3pros-explainer-copy", text));
  });
  main.append(explainer);
}

export function rebuildProspectsPage() {
  const route = normalizeRoutePath(location.pathname);
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .prospects");
  if (!columns || !source || columns.querySelector("#hltv-md3-prospects-root")) return;
  installProspectsStyles();
  const root = createPageRoot("prospects", "md3pros-root", "HLTV Prospects ranking", route);
  root.append(createHeader(source));
  const { layout, main } = createPageLayout("md3pros");
  const aside = createElement("aside", "md3pros-aside");
  const ranking = createProspectRanking(source);
  main.append(ranking.section);
  appendMissedProspects(main, source.querySelector(".prospects-just-missed"));
  appendExplainer(main, document.querySelector(".contentCol .prospects-explainer"));

  appendCountryFilter(aside, document.querySelector(".leftCol .filter-player-input[data-country-search]"), ranking);
  appendEditions(aside, document.querySelector(".leftCol .sidebar-box"));
  const spotlightSource = document.querySelector(".leftCol .prospects-spotlights") || document.querySelector(".right2Col .prospects-spotlights");
  appendSpotlights(aside, spotlightSource);
  if (aside.childElementCount) {
    layout.prepend(aside);
    mountMobileFilters(main, aside, "prospects");
  }
  root.append(layout);
  columns.classList.add("md3pros-mounted");
  columns.append(root);
}
