import { rememberFocus } from "../components/state/refresh-focus.js";
import { createPageRoot } from "../layout/page-root.js";
import { awardTable } from "../components/hltv/player-awards/table.js";
import { createActionLink } from "../components/actions/button.js";
import { buildAwardHighlights, buildAwardDescription } from "../components/hltv/player-awards/highlights.js";
import { createFilterLayout, createFilterPanel, adoptFilterPanel } from '../components/selection/filters.js';
import { createNativeButton } from "../components/actions/native-button.js";
import { normalizeRoutePath, isPlayerAwardsRoute } from "../core/routes.js";
import { commitStartupPageRender } from "../core/startup.js";
import { location } from "../core/navigation.js";
import { installPlayerAwardsStyles } from "../components/hltv/player-awards/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceHref, sourceImage } from "../data/source.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createCard } from "../components/containment/card.js";

import { renderProfileDataNode } from "../components/hltv/profile/data-node.js";
import { awardsRefreshBoundSources, playerAwardsState } from "../components/hltv/player-awards/state.js";
import { pageClearTimeout, pageTimeout } from "../core/resources.js";
function rebuildPlayerAwardsPage() {
  const route = normalizeRoutePath(location.pathname);
  const isEvp = route === "/players/evp";
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(isEvp ? ":scope > .contentCol .evp-page" : ":scope > .contentCol .mvp-page");
  if (!columns || !source || document.getElementById("hltv-md3-awards-root")) return;
  installPlayerAwardsStyles();
  const root = createPageRoot("awards", "md3aw-root", isEvp ? "HLTV EVP awards" : "HLTV MVP awards", route);
  const pageHeader = createElement("header", "md3aw-page-header");
  const headerCopy = createElement("div", "md3aw-page-header-copy");
  headerCopy.append(
    createElement("p", "md3aw-kicker", "HLTV · PLAYER AWARDS"),
    createElement("h1", "md3aw-page-title", isEvp ? "Exceptionally Valuable Players" : "Most Valuable Players")
  );
  if (isEvp) {
    pageHeader.classList.add("is-evp");
    pageHeader.append(headerCopy);
    const description = buildAwardDescription(source);
    if (description) pageHeader.append(description);
  } else {
    pageHeader.classList.add("has-spotlight");
    const spotlightSource = source.querySelector(".header-wrap");
    const event = sourceText(spotlightSource, [".mvp-event"]);
    const player = sourceText(spotlightSource, [".mvp-name"]) || "MVP";
    const rating = Array.from(spotlightSource?.querySelector(".mvp-rating")?.childNodes || [])
      .map(node => node.textContent.trim()).filter(Boolean).join(" · ");
    const spotlight = createElement("section", "md3aw-spotlight");
    spotlight.setAttribute("aria-label", "Latest MVP");
    const spotlightCopy = createElement("div", "md3aw-spotlight-copy");
    spotlightCopy.append(
      createElement("p", "md3aw-kicker", "LATEST EVENT MVP"),
      createElement("h2", "md3aw-spotlight-name", player)
    );
    if (event) spotlightCopy.append(createElement("p", "md3aw-event-name", event));
    if (rating) spotlightCopy.append(createElement("p", "md3aw-rating", rating));
    const playerHref = safeProfileHref(sourceHref(spotlightSource?.querySelector(".mvp-name")));
    const linkedName = spotlightCopy.querySelector(".md3aw-spotlight-name");
    if (linkedName && playerHref) {
      const link = dataAnchor(playerHref, "md3aw-player-link", player);
      linkedName.replaceChildren(link);
    }
    const art = createElement("div", "md3aw-spotlight-art");
    const playerImage = sourceImage(spotlightSource, ".mvp-bodyshot", 420);
    if (playerImage) {
      const image = createElement("img", "md3aw-spotlight-photo");
      image.src = playerImage.src;
      image.alt = playerImage.alt || player;
      image.loading = "lazy";
      image.decoding = "async";
      art.append(image);
    }
    spotlight.append(spotlightCopy, art);
    pageHeader.append(headerCopy, spotlight);
  }
  root.append(pageHeader);
  const highlights = buildAwardHighlights(source, isEvp);
  if (highlights) root.append(highlights);
  const sourceTableSection = source.querySelector(".multiple-appearances-section");
  const sourceTable = sourceTableSection?.querySelector(".multiple-appearances-table-wrapper table");
  if (sourceTableSection && sourceTable) {
    const tableCard = createCard({ tag: "section", className: "md3aw-table-card", label: void 0 });
    const tableHeading = sourceText(sourceTableSection, [".multiple-appearances-section-title h2"]) || (isEvp ? "All HLTV EVPs" : "All HLTV MVPs");
    tableCard.append(createElement("h2", "md3aw-table-title", tableHeading));
    const filters = sourceTableSection.querySelector(".accolade-table-filters");
    const controls = createFilterPanel({ tag: "div", className: "md3aw-controls" });
    if (filters) {
      const versionFilter = filters.querySelector(".accolade-version-filter");
      if (versionFilter) {
        const segmented = createElement("div", "md3aw-segmented");
        segmented.setAttribute("role", "group");
        segmented.setAttribute("aria-label", "Game version");
        Array.from(versionFilter.querySelectorAll(".accolade-version-option")).forEach((sourceOption) => {
          const button = createNativeButton({ className: "md3aw-filter-option", label: sourceOption.textContent.replace(/\s+/g, " ").trim() });
          button.type = "button";
          button.setAttribute("aria-pressed", sourceOption.classList.contains("active") ? "true" : "false");
          button.addEventListener("click", () => sourceOption.click());
          segmented.append(button);
        });
        if (segmented.childElementCount) controls.append(segmented);
      }
      Array.from(filters.children).filter((child) => child !== versionFilter).forEach((filterSource) => {
        const renderedFilter = renderProfileDataNode(filterSource, { remaining: 220, images: 40, backgroundChecks: 24 });
        if (renderedFilter) controls.append(renderedFilter);
      });
    }
    const toggle = sourceTableSection.querySelector(".multiple-appearances-section-title .toggle");
    if (toggle) {
      const toggleInput = toggle.querySelector('input[type="checkbox"]');
      const toggleAction = toggle.querySelector("[hx-get]") || toggleInput;
      if (toggleInput && toggleAction) {
        const switchLabel = Array.from(toggle.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.nodeValue).join(" ").replace(/\s+/g, " ").trim() || "Filter results";
        const switchButton = createNativeButton({ className: "md3aw-switch", label: void 0 });
        switchButton.type = "button";
        switchButton.setAttribute("role", "switch");
        switchButton.setAttribute("aria-label", switchLabel);
        switchButton.setAttribute("aria-checked", toggleInput.checked ? "true" : "false");
        switchButton.append(createElement("span", "md3aw-switch-label", switchLabel), createElement("span", "md3aw-switch-track"));
        switchButton.addEventListener("click", () => toggleAction.click());
        controls.append(switchButton);
      }
    }
    if (controls.childElementCount) {
      controls.prepend(createElement("h2", "", "Filters"));
      const country = controls.querySelector("select");
      if (country && !country.hasAttribute("aria-label")) country.setAttribute("aria-label", "Nationality");
      controls.append(createActionLink(route, "md3aw-reset", "Reset filters", { compact: true }));
      adoptFilterPanel(controls);
    }
    tableCard.append(awardTable(sourceTable, tableHeading));
    root.append(controls.childElementCount ? createFilterLayout(tableCard, controls) : tableCard);
  }
  columns.classList.add("md3awards-mounted");
  columns.append(root);
  if (!awardsRefreshBoundSources.has(source)) {
    const queueCurrentAwardsRefresh = () => {
      const currentRoute = normalizeRoutePath(location.pathname);
      const currentRoot = document.getElementById("hltv-md3-awards-root");
      if (currentRoot?.dataset.hltvMd3Route === currentRoute) queuePlayerAwardsRefresh(currentRoute);
    };
    source.addEventListener("input", queueCurrentAwardsRefresh, true);
    source.addEventListener("change", queueCurrentAwardsRefresh, true);
    source.addEventListener("submit", queueCurrentAwardsRefresh, true);
    awardsRefreshBoundSources.add(source);
  }
}
function queuePlayerAwardsRefresh(route = normalizeRoutePath(location.pathname)) {
  pageClearTimeout(playerAwardsState.awardsRefreshTimer);
  playerAwardsState.awardsRefreshTimer = pageTimeout(() => {
    playerAwardsState.awardsRefreshTimer = 0;
    if (!isPlayerAwardsRoute(location.pathname) || normalizeRoutePath(location.pathname) !== route) return;
    const previousRoot = document.getElementById("hltv-md3-awards-root");
    if (!previousRoot || previousRoot.dataset.hltvMd3Route !== route) return;
    const columns = previousRoot.closest(".colCon");
    const scroll = [window.scrollX, window.scrollY];
    const restoreFocus = rememberFocus(previousRoot);
    previousRoot.remove();
    columns?.classList.remove("md3awards-mounted");
    rebuildPlayerAwardsPage();
    commitStartupPageRender();
    restoreFocus(document.getElementById("hltv-md3-awards-root"));
    window.scrollTo(scroll[0], scroll[1]);
  }, 360);
}
export {
  queuePlayerAwardsRefresh,
  rebuildPlayerAwardsPage
};
