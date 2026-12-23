import { createFilterPanel, mountMobileFilters } from '../components/selection/filters.js';
import { createStatus } from "../components/communication/status.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { installProspectsStyles } from "../components/hltv/prospects/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { createActionLink } from "../components/actions/button.js";
import { dataAnchor } from "../components/navigation/link.js";
import { appendDataImage, appendPlayerFlag } from "../components/media/image.js";
import { createCard } from "../components/containment/card.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { placementLabel } from "../components/hltv/placement.js";
function rebuildProspectsPage() {
  const route = normalizeRoutePath(location.pathname);
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .prospects");
  if (!columns || !source || columns.querySelector("#hltv-md3-prospects-root")) return;
  installProspectsStyles();
  const root = createElement("main", "md3pros-root");
  root.id = "hltv-md3-prospects-root";
  root.dataset.hltvMd3Route = route;
  root.setAttribute("aria-label", "HLTV Prospects ranking");
  const sourceTitle = sourceText(source, [".prospects-header-text"]) || document.title;
  const title = sourceTitle.replace(/^HLTV\s+/i, "").trim();
  const articleSource = source.querySelector(".prospects-article[href]");
  const articleHref = articleSource ? safeProfileHref(articleSource.getAttribute("href")) : "";
  const header = createElement("header", "md3pros-hero");
  const headerCopy = createElement("div", "md3pros-hero-copy");
  headerCopy.append(
    createElement("h1", "md3pros-title", title)
  );
  const headerActions = createElement("div", "md3pros-hero-actions");
  const pagination = source.querySelector(".prospects-prev-next");
  const previous = pagination?.querySelector("a.pagination-prev[href]:not(.inactive)");
  const next = pagination?.querySelector("a.pagination-next[href]:not(.inactive)");
  if (previous) headerActions.append(createActionLink(safeProfileHref(previous.getAttribute("href")), "md3pros-action is-outlined", "Previous edition", { primary: true, compact: false }));
  if (next) headerActions.append(createActionLink(safeProfileHref(next.getAttribute("href")), "md3pros-action is-outlined", "Next edition", { primary: true, compact: false }));
  if (articleHref) headerActions.append(createActionLink(articleHref, "md3pros-action", "Read the analysis", { primary: true, compact: false }));
  header.append(headerCopy);
  if (headerActions.childElementCount) header.append(headerActions);
  root.append(header);
  const layout = createElement("div", "md3pros-layout");
  const main = createElement("div", "md3pros-main");
  const aside = createElement("aside", "md3pros-aside");
  const rankSection = createElement("section", "md3pros-section");
  rankSection.setAttribute("aria-label", "Top Prospects ranking");
  const rankHeader = createElement("header", "md3pros-section-header");
  const rankTitle = sourceText(source.querySelector(".prospects-section:not(.prospects-just-missed)"), [".prospects-section-title"]) || "Top 50 prospects";
  const topRows = Array.from(source.querySelectorAll(".prospects-section:not(.prospects-just-missed) .prospects-entry"));
  rankHeader.append(createElement("h2", "md3pros-section-title", rankTitle.startsWith("#") ? "Top 50 prospects" : rankTitle));
  const resultCount = createElement("span", "md3pros-count");
  resultCount.setAttribute("aria-live", "polite");
  resultCount.textContent = topRows.length + " players";
  rankHeader.append(resultCount);
  const entryGrid = createElement("div", "md3pros-entry-grid");
  const buildEntry = (rowSource, index, isMissed = false) => {
    const rankCell = rowSource.querySelector(".prospects-td-rank");
    const playerCell = rowSource.querySelector(".prospects-td-player");
    const teamCell = rowSource.querySelector(".prospects-td-team");
    const playerLinkSource = playerCell?.querySelector("a[href]");
    const teamLinkSource = teamCell?.querySelector("a[href]");
    const playerHref = playerLinkSource ? safeProfileHref(playerLinkSource.getAttribute("href")) : "";
    const teamHref = teamLinkSource ? safeProfileHref(teamLinkSource.getAttribute("href")) : "";
    const nickname = sourceText(playerCell, [".prospects-nick"]) || playerLinkSource?.textContent.replace(/\s+/g, " ").trim() || "Prospect";
    const realName = sourceText(playerCell, [".prospects-realname"]);
    const countryFlag = sourceImage(playerCell, ".prospects-flag", 36);
    const country = countryFlag?.alt || "";
    const playerPortrait = sourceImage(playerCell, ".prospects-picture", 64);
    const teamLogo = sourceImage(teamCell, ".prospects-team-logo", 48);
    const teamName = teamCell?.textContent.replace(/\s+/g, " ").trim() || "No team";
    const age = sourceText(rowSource, [".prospects-td-age"]);
    const rank = sourceText(rankCell, [".prospects-rank"]) || String(index + 1);
    const movementSource = rankCell?.querySelector(".prospects-movement");
    const movementSymbol = sourceText(movementSource, [".prospects-movement-symbol"]);
    const movementPlaces = sourceText(movementSource, [".prospects-movement-places"]);
    const movementText = (movementSource?.textContent || "").replace(/\s+/g, " ").trim();
    const movementLabel = movementSymbol ? `${movementSymbol}${movementPlaces}` : /new/i.test(movementText) ? "NEW" : "";
    const movementClass = movementSymbol.includes("▲") ? " is-up" : movementSymbol.includes("▼") ? " is-down" : movementLabel === "NEW" ? " is-new" : "";
    const card = createElement("article", "md3pros-entry" + (isMissed ? " is-missed" : ""));
    card.dataset.country = country.toLocaleLowerCase();
    const rankWrap = createElement("div", "md3pros-rank-wrap");
    const rankLink = playerHref ? dataAnchor(playerHref, "md3pros-rank") : createElement("span", "md3pros-rank");
    if (isMissed) rankLink.textContent = sourceText(rankCell, [".prospects-rank"]);
    else rankLink.append(placementLabel(rank));
    rankWrap.append(rankLink);
    if (movementLabel) rankWrap.append(createElement("span", "md3pros-movement" + movementClass, movementLabel));
    const identity = createElement(playerHref ? "a" : "div", "md3pros-player");
    if (playerHref) identity.href = playerHref;
    const art = createElement("span", "md3pros-player-art");
    if (playerPortrait) appendDataImage(art, playerPortrait, "md3pros-player-photo", playerPortrait.alt || nickname);
    else art.append(createElement("span", "md3pros-player-initials", nickname.slice(0, 2).toUpperCase()));
    const copy = createElement("span", "md3pros-player-copy");
    const nickLine = createElement("span", "md3pros-nick-line");
    if (countryFlag) appendPlayerFlag(nickLine, countryFlag, "md3pros-flag");
    nickLine.append(createElement("strong", "md3pros-nickname", nickname));
    copy.append(nickLine);
    if (realName) copy.append(createElement("span", "md3pros-realname", realName));
    identity.append(art, copy);
    const metadata = createElement("div", "md3pros-meta");
    const team = createElement(teamHref ? "a" : "span", "md3pros-team");
    if (teamHref) team.href = teamHref;
    if (teamLogo && !/noLogo\.svg/i.test(teamLogo.src)) appendDataImage(team, teamLogo, "md3pros-team-logo", "");
    team.append(createElement("span", "md3pros-team-name", teamName));
    metadata.append(team);
    if (age) metadata.append(createElement("span", "md3pros-age", `${age} yrs`));
    if (rankLink.textContent) card.append(rankWrap);
    card.append(identity, metadata);
    return card;
  };
  topRows.forEach((row, index) => entryGrid.append(buildEntry(row, index)));
  const emptyState = createStatus({tag:"p",className:"md3pros-empty",label:"No prospects match the selected country.",kind:"status"});
  emptyState.hidden = true;
  rankSection.append(rankHeader, entryGrid, emptyState);
  main.append(rankSection);
  const missedSource = source.querySelector(".prospects-just-missed");
  const missedRows = Array.from(missedSource?.querySelectorAll(".prospects-entry") || []);
  if (missedRows.length) {
    const missedSection = createElement("section", "md3pros-section");
    missedSection.append(createElement("h2", "md3pros-section-title", sourceText(missedSource, [".prospects-section-title"]) || "Just missed out"));
    const missedGrid = createElement("div", "md3pros-missed-grid");
    missedRows.forEach((row, index) => missedGrid.append(buildEntry(row, index + 1, true)));
    missedSection.append(missedGrid);
    main.append(missedSection);
  }
  const explainerSource = document.querySelector(".contentCol .prospects-explainer");
  if (explainerSource) {
    const explainer = createElement("section", "md3pros-section md3pros-explainer");
    explainer.append(createElement("h2", "md3pros-section-title", sourceText(explainerSource, ["h2"]) || "About the ranking"));
    Array.from(explainerSource.querySelectorAll("p")).forEach((paragraph) => {
      const text = paragraph.textContent.replace(/\s+/g, " ").trim();
      if (text) explainer.append(createElement("p", "md3pros-explainer-copy", text));
    });
    main.append(explainer);
  }
  const filterSource = document.querySelector(".leftCol .sidebar-box");
  if (filterSource) {
    const archiveCard = createFilterPanel({ tag: "section", className: "md3pros-side-card" });
    archiveCard.append(createElement("h2", "md3pros-side-title", "Browse editions"));
    Array.from(filterSource.querySelectorAll(".filter-column-con")).forEach((groupSource) => {
      const label = sourceText(groupSource, [".filter-column-header"]);
      const links = Array.from(groupSource.querySelectorAll('.filter-column-content a[href^="/players/prospects/"]'));
      if (!label || !links.length) return;
      const group = createElement("div", "md3pros-edition-group");
      group.append(createElement("h3", "md3pros-edition-label", label));
      const list = createElement("div", "md3pros-edition-links");
      links.forEach((linkSource) => {
        const href = safeProfileHref(linkSource.getAttribute("href"));
        const labelText = linkSource.textContent.replace(/\s+/g, " ").trim();
        if (!href || !labelText) return;
        const link = dataAnchor(href, "md3pros-edition-link" + (linkSource.classList.contains("selected") ? " is-active" : ""), labelText);
        if (linkSource.classList.contains("selected")) link.setAttribute("aria-current", "page");
        list.append(link);
      });
      if (list.childElementCount) {
        group.append(list);
        archiveCard.append(group);
      }
    });
    if (archiveCard.querySelector(".md3pros-edition-group")) aside.append(archiveCard);
  }
  const countryCounts = /* @__PURE__ */ new Map();
  topRows.forEach((row) => {
    const country = sourceImage(row.querySelector(".prospects-td-player"), ".prospects-flag", 36)?.alt;
    if (country) countryCounts.set(country, (countryCounts.get(country) || 0) + 1);
  });
  const filterInput = document.querySelector(".leftCol .filter-player-input[data-country-search]");
  let countries = [];
  try {
    countries = JSON.parse(filterInput?.getAttribute("data-country-search") || "[]");
  } catch (_) {
  }
  if (!countries.length) countries = Array.from(countryCounts.keys()).sort((a, b) => a.localeCompare(b));
  if (countries.length) {
    const countryCard = createFilterPanel({ tag: "section", className: "md3pros-side-card" });
    countryCard.append(createElement("h2", "md3pros-side-title", "Filter by country"));
    const select = createNativeControl({ tag: "select", className: "md3pros-country-select", label: void 0 });
    select.setAttribute("aria-label", "Filter prospects by country");
    const allOption = createNativeControl({ tag: "option", className: "", label: `All countries (${topRows.length})` });
    allOption.value = "";
    select.append(allOption);
    countries.forEach((country) => {
      const option = createNativeControl({ tag: "option", className: "", label: `${country} (${countryCounts.get(country) || 0})` });
      option.value = country;
      select.append(option);
    });
    const hint = createElement("p", "md3pros-filter-hint", "Choose a country to narrow the Top 50 list.");
    countryCard.append(select, hint);
    aside.prepend(countryCard);
    select.addEventListener("change", () => {
      const selected = select.value.toLocaleLowerCase();
      let visibleCount = 0;
      entryGrid.querySelectorAll(".md3pros-entry").forEach((entry) => {
        const visible = !selected || entry.dataset.country === selected;
        entry.hidden = !visible;
        if (visible) visibleCount += 1;
      });
      resultCount.textContent = selected ? `Showing ${visibleCount} of ${topRows.length}` : `${topRows.length} players`;
      emptyState.hidden = visibleCount > 0;
    });
  } else resultCount.textContent = `${topRows.length} players`;
  const spotlightSource = document.querySelector(".leftCol .prospects-spotlights") || document.querySelector(".right2Col .prospects-spotlights");
  const spotlightRows = Array.from(spotlightSource?.querySelectorAll(".prospects-spotlight[href]") || []);
  if (spotlightRows.length) {
    const spotlightCard = createFilterPanel({ tag: "section", className: "md3pros-side-card" });
    spotlightCard.append(createElement("h2", "md3pros-side-title", "Prospect spotlights"));
    const spotlightList = createElement("div", "md3pros-spotlight-list");
    spotlightRows.forEach((itemSource) => {
      const href = safeProfileHref(itemSource.getAttribute("href"));
      if (!href) return;
      const item = dataAnchor(href, "md3pros-spotlight");
      const image = sourceImage(itemSource, "img:not(.flag)", 128);
      if (image) appendDataImage(item, image, "md3pros-spotlight-image", image.alt || "Prospect spotlight");
      const name = sourceText(itemSource, [".prospects-spotlight-name", ".text-ellipsis"]) || itemSource.textContent.replace(/\s+/g, " ").trim();
      const copy = createElement("span", "md3pros-spotlight-copy");
      const flag = sourceImage(itemSource, "img.flag", 36);
      if (flag) appendPlayerFlag(copy, flag, "md3pros-flag");
      copy.append(createElement("strong", "md3pros-spotlight-name", name));
      item.append(copy);
      spotlightList.append(item);
    });
    spotlightCard.append(spotlightList);
    if (spotlightList.childElementCount) aside.append(spotlightCard);
  }
  if (main.childElementCount) layout.append(main);
  if (aside.childElementCount) {
    layout.prepend(aside);
    mountMobileFilters(main, aside, "prospects");
  }
  root.append(layout);
  columns.classList.add("md3pros-mounted");
  columns.append(root);
}
export {
  rebuildProspectsPage
};
