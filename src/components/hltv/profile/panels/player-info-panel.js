import { location } from "../../../../core/navigation.js";
import { createElement } from "../../../foundation/element.js";
function decoratePlayerInfoPanel({ isPlayerInfoPanel, content, sourcePanel }) {
  if (!isPlayerInfoPanel) return;
  const headingSelector = ".md3p-data-heading,.md3p-data-h2,.md3p-data-h3,.md3p-data-h4";
  const headingTexts = (node) => {
    const headings = node?.matches?.(headingSelector) ? [node, ...node.querySelectorAll(headingSelector)] : Array.from(node?.querySelectorAll?.(headingSelector) || []);
    return headings.filter(heading => !heading.closest('.md3p-live-match-card')).map((heading) => heading.textContent.replace(/\s+/g, " ").trim()).filter(Boolean);
  };
  const isStatisticsHeading = (text) => /\b(?:statistics?|ratings?|stats?)\b/i.test(text);
  const isMatchesHeading = (text) => /\bmatches?\b/i.test(text);
  const dataCards = Array.from(content.querySelectorAll(".md3p-panel-batch > .md3p-data-card:not(.md3p-live-match-card)"));
  dataCards.forEach((card) => card.classList.add("md3p-player-info-block"));
  const isMatchSection = section => section.matches(".md3p-player-matches-card") || Boolean(section.querySelector(".md3p-player-fixture"));
  const overview = content.querySelector(".md3p-player-overview") || dataCards.flatMap((card) => Array.from(card.querySelectorAll(".md3p-data-grid"))).find((grid) => Array.from(grid.children).some((section) => headingTexts(section).some(isStatisticsHeading)) && Array.from(grid.children).some((section) => headingTexts(section).some(isMatchesHeading)));
  const infoCard = overview?.closest(".md3p-data-card") || null;
  const decorateMatchSection = (section, title) => {
    section.classList.add("md3p-player-matches-card");
    const fixtures = section.querySelectorAll(".md3p-player-fixture");
    if (fixtures.length) {
      fixtures.forEach(row => row.parentElement.classList.add("md3p-player-match-list"));
      return;
    }
    const matchLinks = Array.from(section.querySelectorAll("a.md3p-data-link[href]")).filter((link) => {
      try {
        return /^\/(?:stats\/)?matches\/\d+(?:\/|$)/.test(new URL(link.getAttribute("href"), location.href).pathname);
      } catch (_) {
        return false;
      }
    });
    if (!matchLinks.length) return;
    let matchList = matchLinks[0].parentElement;
    while (matchList && matchList !== section && !matchLinks.every((link) => matchList.contains(link))) matchList = matchList.parentElement;
    if (matchList && matchList !== section) matchList.classList.add("md3p-player-match-list");
    matchLinks.forEach((match) => {
      match.classList.add("md3p-player-match-card");
      const metaItems = Array.from(match.lastElementChild?.children || []);
      const hasUpcomingContext = /upcoming/i.test(title);
      match.classList.toggle("is-upcoming", hasUpcomingContext && metaItems.length > 1);
      match.classList.toggle("is-completed", hasUpcomingContext && metaItems.length <= 1);
      match.classList.toggle("is-best-match", /best matches?/i.test(title));
    });
  };
  const decoratePlayerInfoSection = (section, allowCombined = false) => {
    const titles = headingTexts(section);
    const coachStats = section.querySelector(".md3p-coach-stats");
    const isStatistics = Boolean(coachStats) || titles.some(isStatisticsHeading);
    const isMatches = isMatchSection(section) || titles.some(isMatchesHeading);
    if (isStatistics && (!isMatches || allowCombined)) {
      section.classList.add("md3p-player-stat-card");
      const statHeading = Array.from(section.querySelectorAll(headingSelector)).find((heading) => isStatisticsHeading(heading.textContent));
      const statMetadata = statHeading?.querySelector(":scope > .md3p-data-span");
      if (statMetadata && !/\s$/.test(statMetadata.previousSibling?.textContent || "")) statMetadata.before(" ");
      else if (statHeading && !statMetadata) {
        const titleText = Array.from(statHeading.childNodes).find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
        if (titleText) titleText.textContent = titleText.textContent.replace(/([^\s])\(/g, "$1 (");
      }
      if (coachStats) {
        section.classList.add("md3p-coach-stat-card");
        coachStats.classList.toggle("is-empty", !coachStats.querySelector(".md3p-coach-stat"));
        for (const note of coachStats.querySelectorAll(".md3p-coach-stat-note")) {
          if (/^Based on 1 (?:map|round)s$/.test(note.textContent)) note.textContent = note.textContent.slice(0, -1);
        }
      } else {
        const metricGrid = Array.from(section.querySelectorAll(".md3p-data-grid,.md3p-data-node")).filter((grid) => grid.children.length >= 4 && !grid.matches(".md3p-data-table") && !grid.closest(".md3p-data-table,table") && !grid.querySelector(".md3p-data-table")).sort((a, b) => b.children.length - a.children.length)[0];
        metricGrid?.classList.add("md3p-player-stat-grid");
      }
      section.querySelectorAll(".md3p-data-table-wrap").forEach((table) => table.classList.add("md3p-player-rating-table"));
    }
    if (isMatches && (!isStatistics || allowCombined)) {
      const title = titles.find(isMatchesHeading) || "";
      decorateMatchSection(section, title);
    }
  };
  if (overview) {
    infoCard?.classList.add("md3p-player-info-card");
    overview.classList.add("md3p-player-overview");
    const sections = Array.from(overview.children);
    const recognizedSections = sections.filter((section) => {
      const titles = headingTexts(section);
      return isMatchSection(section) || titles.some(isStatisticsHeading) || titles.some(isMatchesHeading) || Boolean(section.querySelector(".md3p-data-table,.md3p-coach-stats"));
    });
    overview.classList.toggle("is-single-column", recognizedSections.length <= 1);
    overview.classList.toggle("is-multi-column", recognizedSections.length > 2);
    sections.forEach((section) => decoratePlayerInfoSection(section));
  } else {
    dataCards.forEach((card) => decoratePlayerInfoSection(card));
  }
  const pronunciation = Array.from(content.querySelectorAll(".md3p-data-card")).find((node) => /not sure how to pronounce/i.test(node.textContent || ""));
  pronunciation?.classList.add("md3p-player-pronunciation");
  const pronunciationBox = pronunciation?.firstElementChild;
  pronunciationBox?.classList.add("md3p-player-pronunciation-box");
  const pronunciationCopy = pronunciationBox?.firstElementChild || null;
  pronunciationCopy?.classList.add("md3p-player-pronunciation-copy");
  const sourcePronunciation = Array.from(sourcePanel.querySelectorAll(".player-pronunciation")).find((node) => getComputedStyle(node).display !== "none") || sourcePanel.querySelector(".player-pronunciation");
  const sourceAudio = Array.from(sourcePronunciation?.querySelectorAll("audio, audio source[src]") || []).find((node) => {
    const responsiveBox = node.closest(".smartphone-only,.gtSmartphone-only");
    return !responsiveBox || getComputedStyle(responsiveBox).display !== "none";
  }) || sourcePronunciation?.querySelector("audio, audio source[src]");
  const rawAudioUrl = sourceAudio?.currentSrc || sourceAudio?.getAttribute("src") || sourceAudio?.querySelector?.("source[src]")?.getAttribute("src") || "";
  let pronunciationUrl = null;
  try {
    const parsedAudioUrl = new URL(rawAudioUrl, location.href);
    const audioHost = parsedAudioUrl.hostname.toLowerCase();
    const isHltvAudioHost = audioHost === location.hostname.toLowerCase() || audioHost.endsWith("." + location.hostname.toLowerCase()) || audioHost === "hltv.org" || audioHost.endsWith(".hltv.org");
    if (parsedAudioUrl.protocol === "https:" && isHltvAudioHost) pronunciationUrl = parsedAudioUrl.href;
  } catch (_) {
    pronunciationUrl = null;
  }
  if (pronunciation && pronunciationCopy && pronunciationUrl && !pronunciation.querySelector(".md3p-player-pronunciation-control")) {
    const audio = document.createElement("audio");
    audio.className = "md3p-data-audio md3p-player-pronunciation-control";
    audio.src = pronunciationUrl;
    audio.controls = true;
    audio.preload = "metadata";
    audio.setAttribute("aria-label", "Play player pronunciation");
    const audioWrap = createElement("div", "md3p-player-pronunciation-audio-wrap");
    audioWrap.append(audio);
    const pronunciationLayout = createElement("div", "md3p-player-pronunciation-box");
    pronunciationLayout.append(pronunciationCopy, audioWrap);
    pronunciation.replaceChildren(pronunciationLayout);
  }
  const playerName = document.querySelector("#hltv-md3-profile-root .md3p-title")?.textContent?.trim() || sourcePanel.closest(".playerProfile")?.querySelector(".playerInfoWrapper .playerNickname")?.textContent?.trim() || "";
  const inventoryWrapper = Array.from(content.querySelectorAll(".md3p-data-card")).find((node) => /inventory/i.test(node.textContent || "") && node.querySelector(".md3p-data-button")) || dataCards.find((node) => node.classList.contains("md3p-player-inventory") && node.querySelector(".md3p-data-button"));
  if (inventoryWrapper) {
    inventoryWrapper.classList.add("md3p-player-inventory-wrapper", "md3p-player-inventory");
    const inventoryTitle = Array.from(inventoryWrapper.querySelectorAll(headingSelector)).find((heading) => /inventory|loadout gallery/i.test(heading.textContent || ""));
    if (inventoryTitle) {
      inventoryTitle.classList.add("md3p-player-inventory-title");
      inventoryTitle.textContent = "Loadout Gallery";
      if (!inventoryWrapper.querySelector(".md3p-player-inventory-description")) {
        const inventoryDescription = createElement("p", "md3p-player-inventory-description", `${playerName ? `${playerName}'s ` : ""}CS2 skins, curated in one place.`);
        inventoryTitle.insertAdjacentElement("afterend", inventoryDescription);
      }
    }
    const inventoryButtons = Array.from(inventoryWrapper.querySelectorAll(".md3p-data-button"));
    const inventoryActions = inventoryButtons[0]?.parentElement;
    if (inventoryActions && inventoryButtons.every((button) => inventoryActions.contains(button))) {
      inventoryActions.classList.add("md3p-player-inventory-actions");
    }
    const sponsor = Array.from(inventoryWrapper.querySelectorAll("a.md3p-data-link[href]")).find((link) => /trusted HLTV partner|secured with the highest level protection/i.test(link.textContent || "") || /cs\.money\/market/i.test(link.getAttribute("href") || ""));
    sponsor?.classList.add("md3p-player-sponsor");
  }
  const skinsCard = dataCards.find((card) => headingTexts(card).some((title) => /\bskins\b/i.test(title)) && card.querySelector(".md3p-data-grid"));
  if (skinsCard) {
    skinsCard.classList.add("md3p-player-skins");
    const skinsTitle = Array.from(skinsCard.querySelectorAll(headingSelector)).find((heading) => /\bskins\b/i.test(heading.textContent || ""));
    if (skinsTitle) {
      skinsTitle.classList.add("md3p-player-skins-title");
      skinsTitle.textContent = "Skins";
    }
    const skinNavigationButtons = Array.from(skinsCard.querySelectorAll(".md3p-data-button")).filter((button) => /previous events|next events/i.test(`${button.getAttribute("aria-label") || ""} ${button.textContent || ""}`));
    let skinsToolbar = skinsTitle?.parentElement || null;
    while (skinsToolbar && skinsToolbar !== skinsCard && !skinNavigationButtons.every((button) => skinsToolbar.contains(button))) skinsToolbar = skinsToolbar.parentElement;
    if (skinsToolbar && skinsToolbar !== skinsCard && skinNavigationButtons.length) {
      skinsToolbar.classList.add("md3p-player-skins-toolbar");
    }
    const isSkinLink = (link) => {
      try {
        return /\/skins?\//i.test(new URL(link.getAttribute("href"), location.href).pathname);
      } catch (_) {
        return false;
      }
    };
    const skinGrid = Array.from(skinsCard.querySelectorAll(".md3p-data-grid")).find(
      (grid) => Array.from(grid.children).some((item) => item.matches("a.md3p-data-link[href]") && isSkinLink(item) || Array.from(item.querySelectorAll("a.md3p-data-link[href]")).some(isSkinLink))
    ) || Array.from(skinsCard.querySelectorAll(".md3p-data-grid")).at(-1);
    skinGrid?.classList.add("md3p-player-skin-grid");
    Array.from(skinGrid?.children || []).forEach((skin) => {
      skin.classList.add("md3p-player-skin-card");
      const product = (skin.matches("a.md3p-data-link[href]") && isSkinLink(skin) ? skin : null) || Array.from(skin.querySelectorAll("a.md3p-data-link[href]")).find(isSkinLink);
      if (product && product !== skin && (skin.childElementCount !== 1 || skin.firstElementChild !== product)) skin.replaceChildren(product);
      product?.classList.add("md3p-player-skin-product");
      product?.classList.toggle("is-no-image", !product.querySelector(".md3p-data-image"));
      Array.from(product?.children || []).filter((node) => !node.matches(".md3p-data-image")).forEach((detail) => {
        const label = detail.textContent.replace(/\s+/g, " ").trim();
        if (/^(?:S|ST|STATTRAK(?:™)?)$/i.test(label)) detail.classList.add("md3p-player-skin-badge");
        else if (/^(?:FN|MW|FT|WW|BS|FACTORY NEW|MINIMAL WEAR|FIELD-TESTED|WELL-WORN|BATTLE-SCARRED)$/i.test(label)) detail.classList.add("md3p-player-skin-wear");
        else if (label) detail.classList.add("md3p-player-skin-name");
      });
    });
  }
  Array.from(content.querySelectorAll(".md3p-sticker-grid:not(.md3p-team-sticker-history *)")).forEach((stickerGrid) => {
    stickerGrid.classList.add("md3p-player-sticker-grid");
    const stickerCard = stickerGrid.closest(".md3p-data-card");
    const stickerHeading = Array.from(stickerCard?.querySelectorAll(headingSelector) || []).find((heading) => /stickers/i.test(heading.textContent || ""));
    if (!stickerCard || !stickerHeading) return;
    stickerCard.classList.add("md3p-player-sticker-card");
    const eventName = stickerHeading.dataset.md3pStickerEventName || stickerHeading.textContent.replace(/^Stickers:\s*/i, "").replace(/\s+Stickers$/i, "").trim();
    stickerHeading.classList.add("md3p-player-sticker-title");
    stickerHeading.dataset.md3pStickerEventName = eventName;
    stickerHeading.textContent = eventName ? `${eventName} Stickers` : "Stickers";
    const stickerToolbar = stickerHeading.parentElement;
    stickerToolbar?.classList.add("md3p-player-sticker-toolbar");
    if (eventName && !stickerToolbar?.querySelector(".md3p-player-sticker-description")) {
      const stickerDescription = createElement("p", "md3p-player-sticker-description", `${playerName ? `${playerName}'s ` : ""}stickers from ${eventName}.`);
      stickerHeading.insertAdjacentElement("afterend", stickerDescription);
    }
  });
  const playerGalleryHeading = Array.from(content.querySelectorAll(headingSelector)).find((heading) => /^pictures of\b/i.test(heading.textContent.replace(/\s+/g, " ").trim()));
  playerGalleryHeading?.classList.add("md3p-player-gallery-title");
}
export {
  decoratePlayerInfoPanel
};
