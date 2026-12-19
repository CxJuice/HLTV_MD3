import { createElement } from '../../foundation/element.js';
import { sourceImage, sourceText } from '../../../data/source.js';
import { dataAnchor } from '../../navigation/link.js';
import { appendDataImage } from '../../media/image.js';
import { location } from '../../../core/navigation.js';
import { pageListen } from '../../../core/resources.js';

function featuredTeamLogo(team) {
  const logo = sourceImage(team, ".featured-match-team-logo-img");
  if (!logo || logo.lightSrc && logo.darkSrc) return logo;
  // The hero can supply only the white logo; other native modules have both variants.
  // Match the actual asset, not just a team name, and retain the hero's dimensions.
  const assetKey = (src) => {
    const url = new URL(src, location.href);
    return url.origin + url.pathname;
  };
  const key = assetKey(logo.src);
  for (const image of document.querySelectorAll("img.day-only, img.night-only")) {
    const candidate = sourceImage(image, null, 56);
    if (candidate?.lightSrc && candidate.darkSrc && [candidate.lightSrc, candidate.darkSrc].some((src) => assetKey(src) === key)) {
      return { ...logo, lightSrc: candidate.lightSrc, darkSrc: candidate.darkSrc };
    }
  }
  return logo;
}

function buildHomeFeaturedEvent(eventHub) {
  if (!eventHub) return null;
  const sourceNav = eventHub.querySelector(".event-hub-bottom");
  const featuredEventPath = eventHub.querySelector('a[href*="/events/"]')?.getAttribute("href") || "";
  const featuredEventId = featuredEventPath.match(/\/events\/(\d+)/)?.[1] || "";
  const featuredEventSource = featuredEventId ? Array.from(document.querySelectorAll(".leftCol aside .col-box-con > .event")).find((item) => {
    const itemEventId = (item.matches("a[href]") ? item.getAttribute("href") : item.querySelector("a[href]")?.getAttribute("href") || "").match(/\/events\/(\d+)/)?.[1] || "";
    return itemEventId === featuredEventId;
  }) : null;
  const sourceMedia = eventHub.querySelector('img.event-hub-image,img[src*="/eventbanner/"],img[data-src*="/eventbanner/"]') || eventHub.querySelector('.event-hub-event-logo,.event-logo,.eventlogo,img:not(.featured-match-team-logo-img)') || featuredEventSource?.querySelector('.eventlogo.day-only,.event-logo,img:not(.night-only)');
  const mediaImage = sourceMedia?.matches('img') ? sourceMedia : sourceMedia?.querySelector('img');
  const rawMedia = sourceImage(mediaImage, null, 1200);
  const nativeWidth = mediaImage?.naturalWidth || Number(mediaImage?.getAttribute('width'));
  const nativeHeight = mediaImage?.naturalHeight || Number(mediaImage?.getAttribute('height'));
  const ratio = nativeWidth > 0 && nativeHeight > 0 ? nativeWidth / nativeHeight : 0;
  const featuredEventLogo = rawMedia && { ...rawMedia, width: ratio ? rawMedia.width : 0, height: ratio ? Math.round(rawMedia.width / ratio) : 0 };
  const featuredEventIsBanner = Boolean(rawMedia && (/\/eventbanner\//i.test(rawMedia.src) || ratio >= 2.4));
  const matchHref = eventHub.querySelector('.event-hub-featured-playoff-match[href], .event-hub-featured-match[href], a[href*="/matches/"]')?.getAttribute("href") || eventHub.querySelector('a[href*="/events/"]')?.getAttribute("href") || sourceNav?.querySelector("a[href]")?.getAttribute("href") || "";
  const eventName = sourceText(eventHub, [".featured-playoff-match-name", ".event-hub-title", "h1", "h2"]);
  const stage = sourceText(eventHub, [".featured-playoff-match-stage", ".event-hub-indicator"]);
  const time = sourceText(eventHub, [".featured-playoff-match-timestamp"]);
  const date = sourceText(eventHub, [".featured-playoff-match-time-date"]);
  const teams = Array.from(eventHub.querySelectorAll(".featured-match-team")).slice(0, 2).map((team) => {
    const logo = featuredTeamLogo(team);
    return { name: logo?.alt || sourceText(team, [".team-name"]), logo };
  });
  const showcase = createElement("section", "md3n-event-showcase");
  if (eventName || stage || time || date || teams.length) {
    const summaryClass = "md3n-event-summary" + (teams.length < 2 ? " is-compact" + (featuredEventLogo && !featuredEventIsBanner ? " has-event-logo" : "") : " has-match") + (featuredEventIsBanner && teams.length < 2 ? " has-event-banner" : "");
    const summary = matchHref ? dataAnchor(matchHref, summaryClass) : createElement("div", summaryClass);
    const sides = createElement("span", "md3n-event-sides");
    teams.forEach((team) => {
      const side = createElement("span", "md3n-event-team");
      if (team.logo) appendDataImage(side, team.logo, "md3n-team-logo", "");
      side.append(createElement("strong", "", team.name || "Team"));
      sides.append(side);
    });
    const center = createElement("span", "md3n-event-center");
    center.append(createElement("strong", "md3n-event-name", eventName || "Featured event"));
    if (stage) center.append(createElement("span", "md3n-event-stage", stage));
    if (time) center.append(createElement("span", "md3n-event-time", time));
    if (date) center.append(createElement("span", "md3n-event-date", date));
    if (teams.length >= 2) summary.append(sides);
    else if (featuredEventLogo) {
      const imageClass = featuredEventIsBanner ? "md3n-featured-event-banner" : "md3n-featured-event-logo";
      const logo = appendDataImage(summary, featuredEventLogo, imageClass, "");
      logo?.setAttribute("aria-hidden", "true");
      if (logo) {
        logo.loading = 'eager';
        logo.fetchPriority = 'high';
        if (featuredEventIsBanner && !ratio) logo.style.aspectRatio = 'auto 4 / 1';
        const syncMedia = () => {
          if (!logo.naturalWidth || !logo.naturalHeight) return;
          const banner = /\/eventbanner\//i.test(logo.currentSrc || logo.src) || logo.naturalWidth / logo.naturalHeight >= 2.4;
          summary.classList.toggle('has-event-banner', banner);
          summary.classList.toggle('has-event-logo', !banner);
          logo.classList.toggle('md3n-featured-event-banner', banner);
          logo.classList.toggle('md3n-featured-event-logo', !banner);
          logo.width = logo.naturalWidth; logo.height = logo.naturalHeight;
        };
        pageListen(logo, 'load', syncMedia);
        if (logo.complete) syncMedia();
      }
    }
    summary.append(center);
    showcase.append(summary);
  }
  if (sourceNav) {
    const nav = createElement("nav", "md3n-event-nav");
    nav.setAttribute("aria-label", "Featured event navigation");
    Array.from(sourceNav.querySelectorAll("a[href]")).forEach((source) => {
      const link = dataAnchor(source.getAttribute("href"), "md3n-event-nav-link", source.textContent.trim());
      const target = new URL(link.href, location.href);
      if (target.pathname + target.search === location.pathname + location.search) link.setAttribute("aria-current", "page");
      nav.append(link);
    });
    showcase.append(nav);
  }
  return showcase;
}
export { buildHomeFeaturedEvent };
