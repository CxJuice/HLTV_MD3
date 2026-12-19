import { buildHomeFeaturedEvent } from '../components/hltv/home/featured-event.js';
import { installRebuiltHomeStyles } from "../components/hltv/home/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceImage, sourceText, sourceHref } from "../data/source.js";
import { readMiniGames } from "../data/mini-games.js";
import { dataAnchor } from "../components/navigation/link.js";
import { setPortraitTeam, themePortrait } from "../components/media/player-portrait.js";
import { appendDataImage } from "../components/media/image.js";
import { createEditorialMedia } from '../components/media/editorial-media.js';
import { location } from "../core/navigation.js";
import { collectNewsData } from "../components/hltv/home/model.js";
import { buildModule, addList } from "../components/hltv/module.js";
import { installMatchBadges } from "../components/hltv/home/match-badges.js";
import { installHomeMatchUpdates } from "../components/hltv/home/match-updates.js";
import { populateHomeResults } from "../components/hltv/home/result.js";
import { createList } from "../components/collections/list.js";
import { buildHomeEvent } from "../components/hltv/home/event.js";
import { buildHomeGallery } from "../components/hltv/home/gallery.js";
import { buildHomePlayerOfWeek } from "../components/hltv/home/player-of-week.js";
import { createActionLink, createPillAction } from "../components/actions/button.js";
import { buildHomeColumns } from "../layout/home.js";
import { installHomeResponsiveActions } from "../components/hltv/home/responsive-actions.js";
import { installHomeImageFallbacks } from "../components/hltv/home/image-fallbacks.js";
function rebuildHomeContent() {
  const grid = document.querySelector(".colCon");
  const index = document.querySelector(".contentCol .index");
  if (!grid || !index) return;
  document.getElementById("hltv-md3-home-root")?.remove();
  grid.classList.add("md3-home-mounted");
  installRebuiltHomeStyles();
  const root = createElement("main", "md3-home-data");
  root.id = "hltv-md3-home-root";
  root.setAttribute("aria-label", "HLTV Counter-Strike overview");
  const main = document.createDocumentFragment();
  const support = document.createDocumentFragment();
  const eventHub = document.querySelector(".contentCol .event-hub");
  const archiveHref = index.querySelector('a.button-more[href^="/news/archive"]')?.getAttribute("href") || "/news/archive";
  const predictions = index.querySelector('a.top20-cta-index[href^="/top20/predictions"]');
  if (predictions) {
    const label = predictions.querySelector("img")?.alt || "HLTV Top 20 predictions";
    main.append(dataAnchor(predictions.getAttribute("href"), "md3n-pickems", label));
  }
  const picks = document.querySelector("a.pickems-cta-index[href]");
  if (picks) {
    const label = Array.from(picks.querySelectorAll(".pickems-cta-green,.pickems-cta-right-top,.pickems-cta-live")).map(node => node.textContent.trim()).filter(Boolean).join(" · ");
    const link = dataAnchor(picks.getAttribute("href"),"md3n-pickems",label || "Pick’Em");
    link.dataset.hltvMd3NativeNavigation = "true";
    main.append(link);
  }
  const featuredEvent = buildHomeFeaturedEvent(eventHub);
  if (featuredEvent) main.append(featuredEvent);
  const featured = index.querySelector(":scope > .newsline.article.featured");
  const directLists = Array.from(index.querySelectorAll(":scope > .standard-box.standard-list"));
  const todayRows = Array.from(directLists[0]?.querySelectorAll(".newsline.article") || []);
  const uniqueToday = Array.from(new Set([featured, ...todayRows].filter(Boolean)));
  // Some editions have no dedicated hero. Promote the first illustrated lead once.
  const banner = index.querySelector(".hero-con a[href], a.big-image-news[href]");
  const lead = !banner && uniqueToday.find(item => item.matches(".featured,.breaking-featured") &&
    item.querySelector(".featured-newsimage, picture img") && sourceHref(item));
  const heroSource = banner || lead;
  if (heroSource) {
    const heroImage = banner ? sourceImage(banner, ".hero-image, img", 720) : collectNewsData(lead, { includePhoto: true }).photo;
    const hero = dataAnchor(sourceHref(heroSource), "md3n-home-hero");
    const newsId = new URL(hero.href, location.href).pathname.match(/^\/news\/(\d+)(?:\/|$)/)?.[1];
    const news = lead || Array.from(index.querySelectorAll(".newsline.article")).find((item) => {
      try {
        return newsId && new URL(sourceHref(item), location.href).pathname.match(/^\/news\/(\d+)(?:\/|$)/)?.[1] === newsId;
      } catch (_) {
        return false;
      }
    });
    if (news) hero.href = sourceHref(news);
    const title = sourceText(news, [".featured-newstext", ".newstext"]) || "Featured Counter-Strike coverage";
    const description = sourceText(news, [".featured-small-newstext"]);
    hero.setAttribute("aria-label", title);
    if (heroImage) {
      // A stacked hero needs its image in flow to give the first grid row height.
      const media = createEditorialMedia(heroImage, { className: 'md3n-home-hero-media', imageClass: 'md3n-home-hero-image', loading: 'eager' });
      hero.append(media);
    } else hero.classList.add("is-text-only");
    const copy = createElement("span", "md3n-home-hero-copy");
    copy.append(createElement("span", "md3n-home-hero-kicker", "In focus"), createElement("strong", "md3n-home-hero-title", title));
    if (description) copy.append(createElement("span", "md3n-home-hero-description", description));
    copy.append(createElement("span", "md3n-home-hero-action", "Read story →"));
    hero.append(copy);
    main.append(hero);
  }
  const matchSources = Array.from(document.querySelectorAll(".rightCol aside .hotmatch-box"));
  const matchModule = buildModule("Today's matches", "/matches", "All matches", "md3n-match-module");
  const badges = installMatchBadges(root, matchModule);
  const matchEngine = installHomeMatchUpdates(root, matchModule, matchSources, badges);
  main.append(matchModule.section);
  for (const group of index.querySelectorAll(".newsgrouping")) {
    const heading = sourceText(group, [".newsgrouping-header"]) || "Featured news";
    const rows = Array.from(group.querySelectorAll(".newsline[href]"))
      .filter(item => item.closest(".newsgrouping") === group)
      .map(item => collectNewsData(item, { includePhoto: true })).filter(item => item?.href && item.title);
    if (!rows.length) continue;
    const module = buildModule(heading, "", "", "md3n-featured-list");
    for (const key of ["--groupingTitleTextColor", "--groupingTitleBackgroundColor"]) {
      const color = group.style.getPropertyValue(key).trim();
      if (CSS.supports("color", color)) module.section.style.setProperty(key, color);
    }
    addList(module, rows, "news");
    main.append(module.section);
  }
  const today = uniqueToday.filter(item => item !== lead);
  if (today.length) {
    const module = buildModule("Today's news", archiveHref, "All news", "md3n-news-module");
    addList(module, today.map((item) => collectNewsData(item, { includePhoto: true })).filter((item) => item?.href), "news");
    main.append(module.section);
  }
  const earlierLists = directLists.slice(1);
  const earlierRows = [];
  const seenEarlierRows = new Set([featured, ...uniqueToday].filter(Boolean));
  for (const list of earlierLists) {
    for (const row of list.querySelectorAll(".newsline.article")) {
      if (seenEarlierRows.has(row)) continue;
      seenEarlierRows.add(row);
      earlierRows.push(row);
    }
  }
  if (earlierRows.length) {
    const module = buildModule("Yesterday's news", archiveHref, "More news", "md3n-news-module md3n-news-grid");
    addList(module, earlierRows.map((item) => collectNewsData(item, { includePhoto: true })).filter((item) => item?.href), "news");
    main.append(module.section);
  }
  const previousRows = Array.from(index.querySelectorAll(".old-news-con .newsline.article")).filter((row) => !seenEarlierRows.has(row));
  if (previousRows.length) {
    const module = buildModule("Previous news", archiveHref, "News archive", "md3n-news-module md3n-news-grid");
    addList(module, previousRows.map((item) => collectNewsData(item, { includePhoto: true })).filter((item) => item?.href), "news");
    main.append(module.section);
  }
  const results = Array.from(document.querySelectorAll(".rightCol .result-box"));
  if (results.length) {
    const module = buildModule("Recent results", "/results", "All results", "md3n-result-module");
    const list = createList({ tag: "div", className: "md3n-list md3n-results-list" });
    if (populateHomeResults(module, list, results, badges)) support.append(module.section);
  }
  const leftAsides = Array.from(document.querySelectorAll(".leftCol aside"));
  const findAside = (pattern) => leftAsides.find((aside) => pattern.test(aside.querySelector("h1")?.textContent || ""));
  const rankingAside = leftAsides.find(aside => aside.querySelector(".col-box.rank"));
  if (rankingAside) {
    const rows = Array.from(rankingAside.querySelectorAll(".col-box.rank")).slice(0, 5).map((source) => {
      const team = source.querySelector('a[href*="/team/"]');
      const data = {
        href: team?.getAttribute("href") || "",
        image: sourceImage(source, ".teamImg.day-only, .team-logo, img:not(.night-only)"),
        title: sourceText(source, ['a[href*="/team/"]']),
        description: sourceText(source, [".rankNum"])
      };
      return data;
    }).filter((item) => item.href && item.title);
    if (rows.length) {
      const module = buildModule("World ranking", "/ranking/teams", "Full ranking", "md3n-ranking-module");
      addList(module, rows, "ranking");
      support.append(module.section);
    }
  }
  const eventAside = findAside(/^EVENTS$/i);
  if (eventAside) {
    const rows = Array.from(eventAside.querySelectorAll(".col-box-con > .event")).slice(0, 5).map(buildHomeEvent).filter(Boolean);
    if (rows.length) {
      const module = buildModule("Events", "/calendar", "Calendar", "md3n-events-module");
      const list = createList({ tag: "div", className: "md3n-list" });
      rows.forEach((row) => list.append(row));
      module.content.append(list);
      support.append(module.section);
    }
  }
  const fplAside = findAside(/FPL RANKING/i);
  if (fplAside) {
    const fplHref = fplAside.querySelector("h1 a")?.getAttribute("href") || "/ranking/players";
    const rows = Array.from(fplAside.querySelectorAll(".fpl-player")).slice(0, 5).map((source) => ({
      href: source.getAttribute("href") || "",
      image: sourceImage(source, ".fpl-avatar", 48),
      title: sourceText(source, [".text-ellipsis"]),
      description: sourceText(source, [".fpl-rank"])
    })).filter((item) => item.href && item.title);
    if (rows.length) {
      const module = buildModule("FPL ranking", fplHref, "Complete ranking", "md3n-fpl-module");
      addList(module, rows, "player");
      module.content.querySelectorAll("img.md3n-row-image").forEach(image => {
        image.classList.add("md3-portrait-backdrop");
        themePortrait(image);
      });
      support.append(module.section);
    }
  }
  const activityAside = Array.from(document.querySelectorAll(".right2Col aside")).find((aside) => /RECENT ACTIVITY/i.test(aside.querySelector(".recent-activity h1")?.textContent || ""));
  if (activityAside) {
    // HLTV supplies normal and pro-only discussions together, even on a hidden source rail.
    const pro = document.documentElement.classList.contains("promode");
    const rows = Array.from(activityAside.querySelectorAll(".activitylist > a"))
      .filter(row => !row.matches(pro ? ".no-promode" : ".promode-only") && !row.matches(".hidden,[hidden]") && getComputedStyle(row).display !== "none")
      .map((source) => ({
      category: Array.from(source.classList).find(name => name.endsWith("Cat")) || "",
      href: source.getAttribute("href") || "",
      title: sourceText(source, [".topic"]) || source.textContent.replace(/\s*\d+\s*$/, "").trim(),
      meta: source.textContent.match(/\d+\s*$/)?.[0] || ""
    })).filter((item) => item.href && item.title);
    if (rows.length) {
      const module = buildModule("Recent activity", "/forums", "Open forums", "md3n-activity-module");
      addList(module, rows.slice(0, 20), "activity");
      support.append(module.section);
    }
  }
  const transferAside = Array.from(document.querySelectorAll(".right2Col aside")).find((aside) => /TOP 30 TRANSFERS/i.test(aside.querySelector("h1")?.textContent || ""));
  if (transferAside) {
    const movements = new Map();
    for (const movement of document.querySelectorAll(".transfer-row .transfer-movement")) {
      const href = movement.querySelector('a[href*="/player/"]')?.getAttribute("href");
      if (href && !movements.has(href)) movements.set(href, movement.textContent.trim());
    }
    const rows = Array.from(transferAside.querySelectorAll(".transfer-row")).slice(0, 6).map((source) => {
      const link = source.querySelector('a[href*="/player/"]');
      const href = link?.getAttribute("href");
      const player = sourceImage(source, ".transfer-player-image, .transfer-player-image-container img, a[href*='/player/'] img", 128);
      const sides = Array.from(source.querySelectorAll(".transfer-team-container")).slice(0, 2).map((side) => {
        const image = sourceImage(side, "img.transfer-team-logo:not(.night-only), img:not(.night-only)", 56);
        const noTeam = !!side.querySelector(".transfer-team-no-team, .no-team");
        return {
          noTeam,
          href: noTeam ? "" : sourceHref(side),
          name: sourceText(side, [".transfer-team-no-team", ".transfer-team-name"]) || image?.alt || image?.title || "Team",
          status: sourceText(side, [".transfer-team-status"]),
          image
        };
      });
      return { href, title: link?.textContent.trim() || player?.alt || "Player transfer", image: player, sides,
        movement: sourceText(source, [".transfer-movement"]) || movements.get(href) };
    }).filter(item => item.href && item.sides.length === 2);
    if (rows.length) {
      const module = buildModule("Top transfers", "/transfers", "All transfers", "md3n-transfers");
      const list = createList({ tag: "div", className: "md3n-list" });
      rows.forEach((item) => {
        const row = createElement("div", "md3n-transfer-row");
        const player = dataAnchor(item.href, "md3n-transfer-player");
        player.title = item.title;
        player.setAttribute("aria-label", item.title);
        if (item.movement) {
          row.title = item.movement;
          player.setAttribute("aria-description", item.movement);
        }
        if (item.image) themePortrait(appendDataImage(player, item.image, "md3n-transfer-avatar", ""));
        else player.textContent = item.title.slice(0, 1).toUpperCase();
        const route = createElement("span", "md3n-transfer-route");
        item.sides.forEach((side, index2) => {
          if (index2) route.append(createElement("span", "md3n-transfer-arrow", "→"));
          const team = side.href ? dataAnchor(side.href, "md3n-transfer-team") : createElement("span", "md3n-transfer-team");
          const description = [side.name,side.status].filter(Boolean).join(" · ");
          team.title = description;
          if (!side.href) team.setAttribute("role", "img");
          team.setAttribute("aria-label", description);
          if (side.noTeam) {
            team.classList.add("is-unassigned");
            team.append(createElement("span", "md3n-transfer-status", "No team"));
          } else {
            if (side.image) appendDataImage(team, side.image, "md3n-transfer-logo", "");
            else team.append(createElement("span", "md3n-transfer-initial", side.name.slice(0, 1).toUpperCase()));
            if (side.status) team.append(createElement("span", "md3n-transfer-status", side.status));
          }
          route.append(team);
        });
        if (item.image) {
          player.classList.add("md3-portrait-backdrop");
          setPortraitTeam(player, null, route.lastElementChild?.querySelector("img"));
        }
        row.append(player, route);
        list.append(row);
      });
      module.content.append(list);
      support.append(module.section);
    }
  }
  const galleryAside = findAside(/GALLERIES/i);
  const galleryCard = buildHomeGallery(galleryAside?.querySelector(".col-box-con > .col-box"));
  if (galleryCard) {
    const module = buildModule("Gallery spotlight", "/galleries", "All galleries", "md3n-gallery-module");
    module.content.append(galleryCard);
    support.append(module.section);
  }
  const playerAside = leftAsides.find((aside) => aside.querySelector("a.playerOfTheWeekContainer"));
  const playerCard = buildHomePlayerOfWeek(playerAside?.querySelector("a.playerOfTheWeekContainer"));
  if (playerCard) {
    const module = buildModule("Player of the week", "/stats/leaderboards", "Player stats", "md3n-player-module");
    module.content.append(playerCard);
    support.append(module.section);
  }
  const games = readMiniGames();
  if (games.size) {
    const module = buildModule("Mini games", null, null, "md3n-game-module");
    for (const [href, title] of games) {
      module.content.append(createActionLink(href, "md3n-game-link", "Play " + title));
    }
    support.append(module.section);
  }
  buildHomeColumns({ root, main, support });
  const topActions = createElement("div", "md3n-home-actions");
  const topButton = createPillAction({ label: "Back to top ↑", className: "md3n-home-top-link", primary: false, compact: false });
  topButton.type = "button";
  topButton.addEventListener("click", () => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  topActions.append(topButton);
  root.append(topActions, matchEngine);
  grid.replaceChildren(root);
  root.querySelectorAll(".md3n-news-grid .md3n-row-title").forEach((title) => {
    title.title = title.textContent;
  });
  installHomeResponsiveActions(root);
  installHomeImageFallbacks(root);
}
export {
  rebuildHomeContent
};
