import { createStatus } from "../components/communication/status.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location, pageHistory } from "../core/navigation.js";
import { pageFrame } from "../core/resources.js";
import { installHallOfFameProfileStyles } from "../components/hltv/hall-of-fame-profile/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { appendDataImage, appendPlayerFlag } from "../components/media/image.js";
import { appendFact } from "../components/hltv/hall-of-fame-profile/fact.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createCard } from "../components/containment/card.js";
import { createActionLink } from "../components/actions/button.js";
import { appendAchievements, appendAwards } from "../components/hltv/hall-of-fame-profile/achievements.js";
import { renderProfileEmbed } from "../components/hltv/profile/embed.js";
function rebuildHallOfFameProfilePage() {
  const route = normalizeRoutePath(location.pathname);
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .playerProfile") || document.querySelector(".playerProfile");
  if (!columns || !source || columns.querySelector("#hltv-md3-hof-profile-root")) return;
  installHallOfFameProfileStyles();
  const root = createElement("main", "md3hfp-root");
  root.id = "hltv-md3-hof-profile-root";
  root.dataset.hltvMd3Route = route;
  root.setAttribute("aria-label", "Hall of Fame inductee profile");
  const nameSource = source.querySelector(".playerNameWrapper .playerName");
  const nickname = sourceText(nameSource, [".playerNickname"]) || document.title.replace(/['’]s Counter-Strike Hof Profile.*$/i, "").trim();
  const realName = sourceText(nameSource, [".playerRealname"]);
  const typeLinks = Array.from(source.querySelectorAll(".person-types .person-type"));
  const currentType = typeLinks.find((link) => link.classList.contains("selected"));
  const typeText = currentType?.textContent.replace(/\s+/g, " ").trim() || "";
  const inductedYear = typeText.match(/Inductee\s*(\d{4})/i)?.[1] || "";
  const portraitData = sourceImage(source, ".playerContainer .bodyshot-img", 300);
  const hero = createElement("header", "md3hfp-hero");
  const art = createElement("div", "md3hfp-portrait-wrap");
  if (portraitData) appendDataImage(art, portraitData, "md3hfp-portrait", portraitData.alt || nickname, "eager");
  else art.append(createElement("span", "md3hfp-avatar-fallback", nickname.slice(0, 2).toUpperCase()));
  const heroCopy = createElement("div", "md3hfp-hero-copy");
  const identity = createElement("div", "md3hfp-identity");
  const nameBlock = createElement("div", "md3hfp-name-block");
  nameBlock.append(createElement("p", "md3hfp-kicker", "HLTV · HALL OF FAME"));
  nameBlock.append(createElement("h1", "md3hfp-title", nickname));
  if (realName) nameBlock.append(createElement("p", "md3hfp-real-name", realName));
  identity.append(nameBlock);
  if (inductedYear) identity.append(createElement("span", "md3hfp-inducted-chip", `Inducted ${inductedYear}`));
  heroCopy.append(identity);
  const facts = createElement("div", "md3hfp-facts");
  const info = source.querySelector(".playerInfoWrapper .playerInfo");
  Array.from(info?.querySelectorAll(".playerInfoRow") || []).forEach((row) => {
    const retirement = sourceText(row, [".retired-popup-row > :last-child"]);
    const right = retirement ? "Retired · " + retirement : sourceText(row, [".listRight"]);
    if (!right) return;
    if (row.classList.contains("playerAge")) {
      const split = right.match(/^(.*?)\s*Born\s*(.+)$/i);
      const age = (split?.[1] || right).trim();
      const born = (split?.[2] || "").trim();
      if (age) appendFact(facts, "Age", age);
      if (born) appendFact(facts, "Born", born);
      return;
    }
    const label = row.classList.contains("playerTeam") ? "Current team" : row.classList.contains("playerPrizeMoney") ? "Prize money" : sourceText(row, [".listLeft"]).replace(/\s*\([^)]*\).*$/, "").trim();
    if (label) appendFact(facts, label, right);
  });
  if (facts.childElementCount) heroCopy.append(facts);
  if (typeLinks.length) {
    const profileTypes = createElement("nav", "md3hfp-profile-types");
    profileTypes.setAttribute("aria-label", "Profile type");
    typeLinks.forEach((link) => {
      const href = safeProfileHref(link.getAttribute("href"));
      const label = link.textContent.replace(/Inductee\s*\d{4}/i, "").replace(/\s+/g, " ").trim();
      if (!href || !label) return;
      const typeLink = dataAnchor(href, "md3hfp-profile-type" + (link.classList.contains("selected") ? " is-active" : ""), label);
      if (link.classList.contains("selected")) typeLink.setAttribute("aria-current", "page");
      profileTypes.append(typeLink);
    });
    if (profileTypes.childElementCount) heroCopy.append(profileTypes);
  }
  hero.append(art, heroCopy);
  root.append(hero);
  const content = createElement("div", "md3hfp-content-grid");
  const section = (id, title, className = "") => {
    const node = createElement("section", "md3hfp-section" + (className ? " " + className : ""));
    node.id = id;
    node.append(createElement("h2", "md3hfp-section-title", title));
    return node;
  };
  const navItems = [];
  const rating = sourceText(source, ["#rating .lifetime-rating"]);
  if (rating) {
    const ratingSection = section("md3hfp-rating", "Lifetime Rating");
    const metric = sourceText(source, ["#rating .tooltip-box"]);
    appendFact(ratingSection, metric || "Rating", rating);
    const width = source.querySelector("#rating .rating-meter")?.style.width;
    if (width?.endsWith("%")) {
      const meter = createElement("div", "md3hfp-meter");
      meter.setAttribute("aria-hidden", "true");
      const fill = createElement("div", "");
      fill.style.width = width;
      meter.append(fill);
      ratingSection.append(meter);
    }
    content.append(ratingSection);
    navItems.push(["md3hfp-rating", "Rating"]);
  }
  const video = source.querySelector("#video iframe");
  const embed = video && renderProfileEmbed(video);
  if (embed) {
    const videoSection = section("md3hfp-video", "Profile video");
    videoSection.append(embed);
    content.append(videoSection);
    navItems.push(["md3hfp-video", "Profile video"]);
  }
  const article = source.querySelector("#article a.article-container[href]");
  if (article) {
    const articleSection = section("md3hfp-article", "Article");
    const heading = sourceText(article, [".article-title > :first-child"]) || "Hall of Fame: " + nickname;
    const link = dataAnchor(article.getAttribute("href"), "md3hfp-feature");
    const picture = sourceImage(article, "img", 640);
    if (picture) appendDataImage(link, picture, "md3hfp-feature-picture", "");
    link.append(createElement("strong", "", heading));
    const meta = article.querySelector(".article-info");
    if (meta) link.append(createElement("span", "md3hfp-card-copy", Array.from(meta.childNodes, item => item.textContent.trim()).filter(Boolean).join(" · ")));
    articleSection.append(link);
    content.append(articleSection);
    navItems.push(["md3hfp-article", "Article"]);
  }
  const notableSection = section("md3hfp-notable", "Notable info", "is-wide");
  const notableGrid = createElement("div", "md3hfp-notable-grid");
  const teamSources = Array.from(source.querySelectorAll("#notableInfo .team-container"));
  const lineupSources = Array.from(source.querySelectorAll("#notableInfo .core-lineup-container"));
  teamSources.forEach((teamSource, index) => {
    const teamCard = createCard({ tag: "article", className: "md3hfp-card md3hfp-team-card", label: void 0 });
    const teamHead = createElement("div", "md3hfp-team-head");
    const teamName = sourceText(teamSource, [".team-logo-name .text-ellipsis"]) || sourceText(teamSource, [".team-logo-name"]) || "Notable team";
    const teamLogo = sourceImage(teamSource, ".team-logo-name img:not(.night-only), img", 96);
    if (teamLogo) appendDataImage(teamHead, teamLogo, "md3hfp-team-logo", teamName);
    const teamCopy = createElement("div", "md3hfp-team-copy");
    teamCopy.append(createElement("h3", "md3hfp-card-title", teamName));
    const period = sourceText(teamSource, [".team-period"]);
    if (period) teamCopy.append(createElement("p", "md3hfp-card-subtitle", period));
    teamHead.append(teamCopy);
    teamCard.append(teamHead);
    const lineup = lineupSources[index] || teamSource.parentElement?.querySelector(".core-lineup-container");
    const players = Array.from(lineup?.querySelectorAll(".lineup-player") || []);
    if (players.length) {
      const lineupLabelSource = Array.from(lineup.children).find((child) => !child.matches(".lineup-player"));
      const lineupLabel = lineupLabelSource?.textContent.replace(/\s+/g, " ").trim() || "Core lineup";
      teamCard.append(createElement("p", "md3hfp-lineup-label", lineupLabel));
      const lineupGrid = createElement("div", "md3hfp-lineup-grid");
      players.forEach((playerSource) => {
        const playerLink = playerSource.matches("a[href]") ? playerSource : playerSource.querySelector("a[href]");
        const href = safeProfileHref(playerLink?.getAttribute("href"));
        const playerName = sourceText(playerSource, [".player-name", ".text-ellipsis"]) || playerLink?.textContent.replace(/\s+/g, " ").trim() || playerSource.textContent.replace(/\s+/g, " ").trim() || "Player";
        const item = createElement(href ? "a" : "div", "md3hfp-lineup-player");
        if (href) item.href = href;
        const photo = sourceImage(playerSource, ".player-img", 72);
        const photoWrap = createElement("span", "md3hfp-lineup-art");
        if (photo && !/blankplayer\.svg/i.test(photo.src)) appendDataImage(photoWrap, photo, "md3hfp-lineup-photo", photo.alt || playerName);
        else photoWrap.append(createElement("span", "md3hfp-lineup-initials", playerName.slice(0, 2).toUpperCase()));
        const copy = createElement("span", "md3hfp-lineup-copy");
        copy.append(createElement("strong", "md3hfp-lineup-name", playerName));
        const flag = sourceImage(playerSource, ".flag", 36);
        if (flag) appendPlayerFlag(copy, flag, "md3hfp-flag");
        item.append(photoWrap, copy);
        lineupGrid.append(item);
      });
      teamCard.append(lineupGrid);
    }
    notableGrid.append(teamCard);
  });
  const tournamentSources = Array.from(source.querySelectorAll("#commiteeHighlights .lineup-event"));
  if (tournamentSources.length) {
    const eventCard = createCard({ tag: "section", className: "md3hfp-card md3hfp-event-card", label: void 0 });
    eventCard.append(createElement("h3", "md3hfp-card-title", "Notable tournaments"));
    const eventList = createElement("div", "md3hfp-event-list");
    tournamentSources.forEach((eventSource) => {
      const sourceAnchor = eventSource.matches("a[href]") ? eventSource : eventSource.querySelector("a[href]");
      const href = safeProfileHref(sourceAnchor?.getAttribute("href"));
      const eventImage = sourceImage(eventSource, ".event-logo-img", 72);
      const eventName = (eventImage?.alt || sourceAnchor?.textContent || eventSource.textContent || "Tournament").replace(/\s+/g, " ").replace(/\s*-\s*$/, "").trim();
      const row = createElement("div", "md3hfp-event-row");
      if (eventImage && !/noLogo\.svg/i.test(eventImage.src)) appendDataImage(row, eventImage, "md3hfp-event-logo", eventName);
      const label = href ? dataAnchor(href, "md3hfp-event-name", eventName) : createElement("span", "md3hfp-event-name", eventName);
      row.append(label);
      eventList.append(row);
    });
    eventCard.append(eventList);
    notableGrid.append(eventCard);
  }
  if (notableGrid.childElementCount) {
    notableSection.append(notableGrid);
    content.append(notableSection);
    navItems.push(["md3hfp-notable", "Notable info"]);
  }
  const quoteSources = Array.from(source.querySelectorAll(".commitee-highlights .hof-slider-element"));
  if (quoteSources.length) {
    const quoteSection = section("md3hfp-highlights", "Committee highlights", "is-wide");
    const quoteGrid = createElement("div", "md3hfp-quote-grid");
    quoteSources.slice(0, 8).forEach((quoteSource) => {
      const quoteText = Array.from(quoteSource.childNodes).filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent.replace(/\s+/g, " ").trim()).filter(Boolean).join(" ");
      const author = sourceText(quoteSource, [".comitee-member"]).replace(/^\s*[-–—]\s*/, "").trim();
      if (!quoteText) return;
      const card = createElement("blockquote", "md3hfp-quote-card");
      card.append(createElement("p", "md3hfp-quote-text", quoteText));
      if (author) card.append(createElement("footer", "md3hfp-quote-author", author));
      quoteGrid.append(card);
    });
    if (quoteGrid.childElementCount) {
      quoteSection.append(quoteGrid);
      content.append(quoteSection);
      navItems.push(["md3hfp-highlights", "Highlights"]);
    }
  }
  const achievementsSection = section("md3hfp-achievements", "Achievements");
  const achievementSource = source.querySelector("#achievements .hof-player-achievements:not(.hidden)");
  const achievementText = achievementSource?.textContent.replace(/\s+/g, " ").trim() || "";
  const achievementBody = createElement("div", "md3hfp-card md3hfp-status-card");
  if (!appendAchievements(achievementBody, source)) {
    if (achievementText && /no achievements recorded/i.test(achievementText)) {
      achievementBody.append(createStatus({tag:"p",className:"md3hfp-empty",label:"No player achievements are recorded yet.",kind:"status"}));
    } else if (achievementText) {
      achievementBody.append(createElement("p", "md3hfp-card-copy", achievementText));
    } else {
      achievementBody.append(createStatus({tag:"p",className:"md3hfp-empty",label:"No achievement data available.",kind:"status"}));
    }
  }
  achievementsSection.append(achievementBody);
  content.append(achievementsSection);
  navItems.push(["md3hfp-achievements", "Achievements"]);
  const trophySection = section("md3hfp-trophies", "Trophies");
  const trophySource = source.querySelector(".hof-trophy-section .legacy-btn")?.closest(".hof-trophy-section") || source.querySelector(".hof-trophy-section:has(.hof-faded)");
  const trophyInfo = sourceText(trophySource, [".hof-faded"]);
  const trophyCard = createElement("div", "md3hfp-card md3hfp-status-card");
  appendAwards(trophyCard, source);
  if (trophyInfo || !trophyCard.childElementCount) trophyCard.append(createElement("p", "md3hfp-card-copy", trophyInfo || "No trophy data available."));
  const legacySource = trophySource?.querySelector("a.legacy-btn[href]");
  const legacyHref = legacySource ? safeProfileHref(legacySource.getAttribute("href")) : "";
  if (legacyHref) trophyCard.append(createActionLink(legacyHref, "md3hfp-action", legacySource.textContent.replace(/\s+/g, " ").trim() || "View legacy stats", { primary: false, compact: false }));
  trophySection.append(trophyCard);
  content.append(trophySection);
  navItems.push(["md3hfp-trophies", "Trophies"]);
  const gallerySource = source.querySelector(".gallery-grid");
  const galleryLinks = Array.from(gallerySource?.querySelectorAll('a[href^="/gallery/view/"]') || []);
  if (galleryLinks.length) {
    const gallerySection = section("md3hfp-photos", `Pictures of ${nickname}`, "is-wide");
    const galleryHeader = createElement("div", "md3hfp-section-actions");
    const allPhotosSource = source.querySelector('a[href*="/galleries?player="]');
    const allPhotosHref = safeProfileHref(allPhotosSource?.getAttribute("href"));
    if (allPhotosHref) galleryHeader.append(createActionLink(allPhotosHref, "md3hfp-action", allPhotosSource.textContent.replace(/\s+/g, " ").trim() || "All photos", { primary: false, compact: false }));
    if (galleryHeader.childElementCount) gallerySection.append(galleryHeader);
    const galleryGrid = createElement("div", "md3hfp-gallery-grid");
    galleryLinks.forEach((photoSource, index) => {
      const href = safeProfileHref(photoSource.getAttribute("href"));
      const image = sourceImage(photoSource, "img", 320);
      if (!href || !image) return;
      const photo = dataAnchor(href, "md3hfp-photo");
      appendDataImage(photo, image, "md3hfp-photo-image", image.alt || `${nickname} photo ${index + 1}`);
      photo.setAttribute("aria-label", `Open photo ${index + 1} of ${nickname}`);
      galleryGrid.append(photo);
    });
    if (galleryGrid.childElementCount) {
      gallerySection.append(galleryGrid);
      content.append(gallerySection);
      navItems.push(["md3hfp-photos", "Pictures"]);
    }
  }
  if (content.childElementCount) root.append(content);
  if (navItems.length) {
    const navigation = createElement("nav", "md3hfp-section-nav");
    navigation.setAttribute("aria-label", "Hall of Fame profile sections");
    const hashes = new Map([["md3hfp-notable", "#notableInfo"], ["md3hfp-highlights", "#commiteeHighlights"], ["md3hfp-achievements", "#achievements"]]);
    for (const name of ["rating", "video", "article"]) hashes.set("md3hfp-" + name, "#" + name);
    navItems.forEach(([id, label]) => {
      const hash = hashes.get(id) || "#" + id;
      const link = dataAnchor(hash, "md3hfp-nav-link", label);
      const target = root.querySelector("#" + CSS.escape(id));
      if (target && (location.hash === hash || location.hash === "#" + id)) pageFrame(() => target.scrollIntoView({ block: "start" }));
      link.addEventListener("click", (event) => {
        if (!target || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        pageHistory.replaceState(history.state, "", hash);
        target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
      });
      navigation.append(link);
    });
    root.insertBefore(navigation, content);
  }
  columns.classList.add("md3hfp-mounted");
  columns.append(root);
}
export {
  rebuildHallOfFameProfilePage
};
