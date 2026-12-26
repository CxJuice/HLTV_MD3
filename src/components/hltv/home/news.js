import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText, sourceHref } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createEditorialMedia } from "../../media/editorial-media.js";
import { location } from "../../../core/navigation.js";
import { collectNewsData } from "./model.js";
import { buildModule, addList } from "../module.js";

export function collectHomeNews(index) {
  const archiveHref = index.querySelector('a.button-more[href^="/news/archive"]')?.getAttribute("href") || "/news/archive";
  const featured = index.querySelector(":scope > .newsline.article.featured");
  const directLists = Array.from(index.querySelectorAll(":scope > .standard-box.standard-list"));
  const todayRows = Array.from(directLists[0]?.querySelectorAll(".newsline.article") || []);
  const uniqueToday = Array.from(new Set([featured, ...todayRows].filter(Boolean)));
  // Some editions have no dedicated hero. Promote the first illustrated lead once.
  const banner = index.querySelector(".hero-con a[href], a.big-image-news[href]");
  const lead = !banner && uniqueToday.find(item => item.matches(".featured,.breaking-featured") &&
    item.querySelector(".featured-newsimage, picture img") && sourceHref(item));
  return { archiveHref, directLists, uniqueToday, banner, lead };
}

export function appendHomeHero(main, index, { banner, lead }) {
  const heroSource = banner || lead;
  if (heroSource) {
    const heroImage = sourceImage(heroSource, banner ? ".hero-image, img" : ".featured-newsimage, picture img", "largest");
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
}

function appendFeaturedGroups(main, index) {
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
}

export function appendHomeNews(main, index, { archiveHref, directLists, uniqueToday, lead }) {
  appendFeaturedGroups(main, index);
  function appendNewsList(rows, heading, action, grid = false) {
    if (!rows.length) return;
    const module = buildModule(heading, archiveHref, action, grid ? "md3n-news-module md3n-news-grid" : "md3n-news-module");
    const articles = rows.map(item => collectNewsData(item, { includePhoto: true })).filter(item => item?.href);
    addList(module, articles, "news");
    main.append(module.section);
  }
  appendNewsList(uniqueToday.filter(item => item !== lead), "Today's news", "All news");

  const earlierLists = directLists.slice(1);
  const earlierRows = [];
  const seenEarlierRows = new Set(uniqueToday);
  for (const list of earlierLists) {
    for (const row of list.querySelectorAll(".newsline.article")) {
      if (seenEarlierRows.has(row)) continue;
      seenEarlierRows.add(row);
      earlierRows.push(row);
    }
  }
  appendNewsList(earlierRows, "Yesterday's news", "More news", true);
  const previousRows = Array.from(index.querySelectorAll(".old-news-con .newsline.article")).filter((row) => !seenEarlierRows.has(row));
  appendNewsList(previousRows, "Previous news", "News archive", true);
}
