import { createElement } from "../../foundation/element.js";
import { location } from "../../../core/navigation.js";
import { PageMutationObserver } from "../../../core/resources.js";
import { editorialAllowedTags } from "./state.js";
import { dataAnchor } from "../../navigation/link.js";
import { buildArticleMatchList } from "./match-list.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { adoptArticleSocial, adoptArticlePicture, adoptArticleImage } from "./media.js";
import { buildArticleRanking, wrapArticleTable } from './table.js';
import { buildArticleLiveFeed } from './live-feed.js';
import { bindBrainWidget } from "./brain-reply.js";
import { buildArticleColumns } from './columns.js';
import { buildArticleLinkList } from './blocks.js';
import { buildArticleGallery } from './gallery.js';
import { buildArticleStages } from './stages.js';

function watchResultImage(image) {
  const update = () => image.classList.toggle('is-unavailable', !image.naturalWidth);
  image.addEventListener('error', update);
  image.addEventListener('load', update);
  if (image.complete) update();
}

function enhanceAwardVote(vote) {
  const controls = vote.querySelectorAll('[data-news-vote-option-button], [data-news-vote-cast-button]');
  const sync = () => {
    for (const button of controls) {
      const option = button.closest('[data-news-vote-option]');
      const disabled = vote.classList.contains('disabled') || button.classList.contains('disabled');
      button.tabIndex = disabled ? -1 : 0;
      button.setAttribute('aria-disabled', String(disabled));
      if (option) button.setAttribute('aria-pressed', String(option.classList.contains('selected')));
    }
  };
  for (const button of controls) {
    const label = button.closest('[data-news-vote-option]')?.dataset.newsVote;
    button.setAttribute('role', 'button');
    if (label) button.setAttribute('aria-label', label);
    button.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      if (!event.repeat && button.getAttribute('aria-disabled') === 'false') button.click();
    });
  }
  sync();
  new PageMutationObserver(sync).observe(vote, { subtree: true, attributes: true, attributeFilter: ['class'] });
}

function renderEditorialNode(source) {
  if (source.nodeType === Node.TEXT_NODE) return document.createTextNode(source.nodeValue || "");
  if (!(source instanceof Element)) return null;
  // The page already has a headline. HLTV also uses h1 inside long articles.
  const tag = source.matches('h1') ? 'h2' : source.tagName.toLowerCase();
  if (source.matches('.fragments-overview-button-wrapper')) return null;
  if (source.matches('.fragments')) return buildArticleLiveFeed(source, renderEditorialNode);
  if (source.matches('.newsitem-stages-overview-wrap')) {
    const stages = buildArticleStages(source, renderEditorialNode);
    if (stages) return stages;
  }
  if (source.matches('.newsitem-ranking-grid,.newsitem-vrsranking-grid')) {
    const ranking = buildArticleRanking(source, renderEditorialNode);
    if (ranking) return ranking;
  }
  if (source.matches('.carousel-preview-container')) {
    const gallery = buildArticleGallery(source);
    if (gallery) return gallery;
  }
  // HLTV owns the selection listeners, login gate and voting state on this subtree.
  if (source.matches('.news-vote[data-news-vote-id]')) {
    // The site's Select / Selected labels and disabled rules require .newsdsl.
    const wrapper = createElement('div', 'newsdsl md3a-vote');
    if (source.classList.contains('award')) enhanceAwardVote(source);
    wrapper.append(source);
    return wrapper;
  }
  if (source.matches('.twocol')) {
    const columns = buildArticleColumns(source, renderEditorialNode);
    if (columns) return columns;
  }
  if (source.matches('[data-embed-tweet],.embedded-tweet,.twitter-tweet-rendered')) return adoptArticleSocial(source);
  if (tag === 'table') {
    const matches = buildArticleMatchList(source);
    if (matches) return matches;
  }
  if (["script", "style", "noscript", "source"].includes(tag)) return null;
  if (tag === "img") {
    if (source.matches('.newsitem-match-result-team-con > .flag')) watchResultImage(source);
    return adoptArticleImage(source);
  }
  if (tag === "iframe") {
    const src = source.getAttribute("src") || source.getAttribute("data-src");
    if (!src?.trim()) return null;
    let safeUrl;
    try {
      safeUrl = new URL(src, location.href);
    } catch (_) {
      return null;
    }
    if (!["http:", "https:"].includes(safeUrl.protocol)) return null;
    const frame = createElement("iframe", "md3a-embed");
    frame.src = safeUrl.href;
    const audio = source.closest('.audioCon,.audioWrapper,.audioSpotify,.audioSpotifyVideo');
    if (audio) {
      frame.classList.add('md3a-audio');
      if (audio.matches('.audioSpotify')) frame.classList.add('is-compact');
      if (audio.matches('.audioSpotifyVideo')) frame.classList.add('has-video');
    }
    frame.title = source.getAttribute("title") || (audio ? "Embedded audio" : "Embedded video");
    frame.loading = "lazy";
    frame.allow = source.getAttribute("allow") || "autoplay; fullscreen; picture-in-picture";
    frame.setAttribute("allowfullscreen", "");
    return frame;
  }
  if (tag === "picture") {
    return source.querySelector('img') ? adoptArticlePicture(source) : null;
  }
  if (!editorialAllowedTags.has(tag)) return null;
  let output;
  if (tag === "a") {
    // Some live clip links contain a stray capital I before the URL.
    const href = (source.getAttribute("href") || "").trim().replace(/^I(?=https:\/\/)/, '');
    let safeHref = "";
    try {
      const parsed = new URL(href, location.href);
      if (["http:", "https:", "mailto:"].includes(parsed.protocol)) safeHref = parsed.href;
    } catch (_) {
    }
    output = safeHref ? dataAnchor(safeHref, "md3a-link") : createElement("span", "md3a-inline");
    if (source.getAttribute("target") === "_blank" && output instanceof HTMLAnchorElement) {
      output.target = '_blank';
      output.rel = "noopener noreferrer";
    }
  } else {
    output = createElement(tag, "");
  }
  // Structural table attributes are required for event headers and rankings.
  if (tag === 'td' || tag === 'th') {
    for (const attr of ['colspan', 'rowspan', 'scope']) if (source.hasAttribute(attr)) output.setAttribute(attr, source.getAttribute(attr));
  }
  const sourceClasses = String(source.className || "").split(/\s+/);
  for (const name of sourceClasses) {
    if (/^(?:news-brain-reply|brainanswer)(?:-[\w-]+)?$/.test(name)) output.classList.add(name);
  }
  if (sourceClasses.includes("news-brain-reply")) {
    output.classList.add("md3a-brain");
    output.setAttribute("role", "region");
    output.setAttribute("aria-label", source.querySelector(".news-brain-reply-label")?.textContent.trim() || "HLTV Brain");
  }
  if (tag === "a" && source.matches(".a-reset") && source.querySelector(".a-default")) {
    output.classList.add("md3a-name-link");
  }
  if (tag === "span" && source.matches(".a-default")) output.classList.add("md3a-name-highlight");
  if (source.matches(".news-fact-box")) output.classList.add("md3a-fact-box");
  if (source.matches('.newsitem-ranking,.newsitem-vrsranking,.newsitem-vrsimpact')) output.classList.add('md3a-ranking-block');
  if (source.matches('.newsitem-vrsimpact-table')) output.classList.add('md3a-impact');
  if (source.matches('.newsitem-vrsimpact-note')) output.classList.add('md3a-caption');
  let impactBadge;
  if (source.matches('.newsitem-vrsimpact-team')) {
    output.classList.add('md3a-impact-team');
    impactBadge = appendDataImage(output, sourceImage(source, 'img.statsLogo', 24), 'md3a-ranking-badge', '');
  }
  if (source.matches('.vrs-change')) {
    output.classList.add('md3a-impact-change');
    if (source.matches('.rising')) output.classList.add('md3a-rating-positive');
    if (source.matches('.falling')) output.classList.add('md3a-rating-negative');
  }
  if (source.matches('.featured-quote')) output.classList.add('md3a-quote');
  if (source.matches('.featured-quote-quote')) output.classList.add('md3a-quote-text');
  if (source.matches('.featured-quote-author')) output.classList.add('md3a-quote-author');
  if (source.matches(".imagetext")) output.classList.add("md3a-caption");
  if (tag === "ol" && source.hasAttribute("start")) output.start = source.start;
  if (tag === 'col' && source.hasAttribute('span')) output.setAttribute('span', source.getAttribute('span'));
  if (tag === 'a' && source.querySelector('.news-read-more-image')) output.classList.add('md3a-related-story');
  if (sourceClasses.some(name => /^news-read-more(?:-\d+)?-left$/.test(name))) output.classList.add('md3a-related-media');
  if (sourceClasses.some(name => /^news-read-more(?:-\d+)?-right$/.test(name))) output.classList.add('md3a-related-copy');
  if (sourceClasses.some(name => /^news-read-more-\d+-top$/.test(name))) output.classList.add('md3a-related-label');
  if (sourceClasses.some(name => /^news-read-more-\d+-bottom$/.test(name))) output.classList.add('md3a-related-title');
  if (sourceClasses.includes("image-con")) output.classList.add("md3a-image-frame");
  if (sourceClasses.includes("table-container")) output.classList.add("md3a-table-group");
  if (sourceClasses.includes('caption') || tag === 'figcaption') output.classList.add('md3a-caption');
  if (sourceClasses.includes("event-matches-table")) output.classList.add("md3a-match-table");
  if (sourceClasses.includes("videoCon") || sourceClasses.includes("videoWrapper")) output.classList.add("md3a-video-frame");
  if (sourceClasses.includes("newsitem-match-result")) output.classList.add("md3a-score-summary");
  if (sourceClasses.includes("newsitem-match-result-top")) output.classList.add("md3a-score-header");
  if (sourceClasses.includes("newsitem-match-result-middle")) output.classList.add("md3a-score-main");
  if (sourceClasses.includes("newsitem-match-result-team-con")) output.classList.add("md3a-score-teams");
  if (sourceClasses.includes("newsitem-match-result-team")) output.classList.add("md3a-score-team");
  if (sourceClasses.includes("newsitem-match-result-team-logo-con")) {
    output.classList.add("md3a-score-logo");
    // A team can supply both day and night variants. Render one theme-aware badge.
    const badge = appendDataImage(output, sourceImage(source, "img", 44), "md3a-score-badge", "");
    if (badge) {
      watchResultImage(badge);
      return output;
    }
  }
  if (sourceClasses.includes("newsitem-match-result-score-con")) output.classList.add("md3a-score-numbers");
  if (sourceClasses.includes("newsitem-match-result-score")) {
    output.classList.add("md3a-score-value");
    if (sourceClasses.includes("scorewon")) output.classList.add("is-winner");
    if (!source.textContent.trim() && source.previousElementSibling && source.nextElementSibling) {
      output.classList.add("is-separator");
      output.textContent = ":";
      return output;
    }
  }
  if (sourceClasses.includes("newsitem-match-result-date")) output.classList.add("md3a-score-date");
  if (sourceClasses.includes("newsitem-match-result-map")) output.classList.add("md3a-score-map");
  if (sourceClasses.includes("newsitem-match-result-map-score-won")) output.classList.add("is-winner");
  if (sourceClasses.includes("newsitem-match-stats")) output.classList.add("md3a-match-stats");
  if (sourceClasses.includes("newsitem-match-stats-table")) output.classList.add("md3a-match-stats-table");
  if (source.matches('.newsitem-match-stats-player')) output.classList.add('md3a-stats-player');
  if (source.matches('.newsitem-match-stats-rating.ratingPositive')) output.classList.add('md3a-rating-positive');
  if (source.matches('.newsitem-match-stats-rating.ratingNegative')) output.classList.add('md3a-rating-negative');
  if (sourceClasses.includes("news-block")) output.classList.add("md3a-news-block");
  Array.from(source.childNodes).forEach((child) => {
    if (impactBadge && child.matches?.('img.statsLogo')) return;
    const rendered = renderEditorialNode(child);
    if (rendered) output.append(rendered);
  });
  if ((tag === 'p' || (tag === 'div' && !output.className)) && output.querySelector(':scope > br')) {
    const list = buildArticleLinkList(output.childNodes);
    if (list) return list;
  }
  if (sourceClasses.includes("brainanswer-widget")) bindBrainWidget(source, output);
  if (tag === "th" && source.closest(".newsitem-match-stats-table") && /^rating\s*3\.0$/i.test(output.textContent.replace(/\s+/g, " ").trim())) {
    output.textContent = "Rating 3.0";
    output.style.setProperty("font-size", "10px", "important");
    output.style.setProperty("letter-spacing", "normal", "important");
    output.style.setProperty("white-space", "normal", "important");
  }
  if (tag === "td" && source.closest(".newsitem-match-stats-table")) {
    const playerLinks = Array.from(output.querySelectorAll("a[href]"));
    for (let index = 0; index < playerLinks.length; index += 1) {
      const current = playerLinks[index];
      if (!current.parentNode) continue;
      const currentText = current.textContent.replace(/\s+/g, " ").trim().toLocaleLowerCase();
      for (let nextIndex = index + 1; nextIndex < playerLinks.length; nextIndex += 1) {
        const duplicate = playerLinks[nextIndex];
        if (!duplicate.parentNode || current.href !== duplicate.href) continue;
        const duplicateText = duplicate.textContent.replace(/\s+/g, " ").trim().toLocaleLowerCase();
        if (currentText.length > duplicateText.length && currentText.includes(duplicateText)) duplicate.remove();
        else if (duplicateText.length > currentText.length && duplicateText.includes(currentText)) current.remove();
      }
    }
  }
  if (tag === 'table') return wrapArticleTable(output, { matchStats: sourceClasses.includes('newsitem-match-stats-table') });
  return output;
}
export {
  renderEditorialNode
};
