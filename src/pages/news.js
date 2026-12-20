import { createStatus } from "../components/communication/status.js";
import { installNewsArchiveStyles, installArticleStyles } from "../components/hltv/news/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { createCard } from "../components/containment/card.js";
import { collectNewsData } from "../components/hltv/home/model.js";
import { appendDataImage } from "../components/media/image.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createPillAction } from "../components/actions/button.js";
import { renderEditorialNode } from "../components/hltv/news/editorial-node.js";
import { renderArticleBlocks } from "../components/hltv/news/blocks.js";
import { buildArticleDiscussion } from "../components/hltv/news/discussion.js";
import { buildArchiveFilters } from "../components/selection/archive-filters.js";
function rebuildNewsArchivePage() {
  const columns = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .index");
  const listSource = source?.querySelector(".standard-box.standard-list");
  if (!columns || !source || !listSource || columns.querySelector("#hltv-md3-news-archive-root")) return;
  installNewsArchiveStyles();
  const root = createElement("main", "md3na-root");
  root.id = "hltv-md3-news-archive-root";
  root.setAttribute("aria-label", "HLTV news archive");
  const heading = createElement("header", "md3na-heading");
  heading.append(createElement("h1", "md3na-title", sourceText(source, [".newsheader"]) || "News archive"));
  const sourceCount = source.querySelectorAll(".standard-box.standard-list > .newsline.article").length;
  heading.append(createElement("span", "md3na-count", sourceCount + (sourceCount === 1 ? " story" : " stories")));
  const layout = createElement("div", "md3na-layout");
  const main = createElement("div", "md3na-main");
  const archive = createCard({ tag: "section", className: "md3na-card", label: void 0 });
  archive.setAttribute("aria-label", "Archived news stories");
  const rows = Array.from(listSource.querySelectorAll(":scope > .newsline.article"));
  const list = createElement("div", "md3na-list");
  const status = createStatus({tag:"p",className:"md3na-status",label:undefined,kind:"status"});
  status.setAttribute("role", "status");
  archive.append(list, status);
  const batchSize = 32;
  let cursor = 0;
  let moreButton = null;
  const appendBatch = (event) => {
    const previous = list.lastElementChild;
    moreButton?.remove();
    moreButton = null;
    const fragment = document.createDocumentFragment();
    const end = Math.min(cursor + batchSize, rows.length);
    for (; cursor < end; cursor += 1) {
      const data = collectNewsData(rows[cursor]);
      if (!data?.href || !data.title) continue;
      const item = dataAnchor(data.href, "md3na-row md3na-link");
      if (data.image) appendDataImage(item, data.image, "md3na-flag", data.image.alt || "");
      const copy = createElement("div", "md3na-copy");
      copy.append(createElement("span", "md3na-headline", data.title));
      if (data.description) copy.append(createElement("span", "md3na-description", data.description));
      item.append(copy);
      if (data.meta) item.append(createElement("span", "md3na-meta", data.meta));
      fragment.append(item);
    }
    list.append(fragment);
    if (event?.detail === 0) previous?.nextElementSibling?.focus();
    status.textContent = cursor < rows.length ? `Showing ${Math.min(cursor, rows.length)} of ${rows.length} stories` : `${Math.min(cursor, rows.length)} stories shown`;
    if (cursor < rows.length) {
      moreButton = createPillAction({ label: "Show more news", className: "md3na-more", primary: false, compact: false });
      moreButton.type = "button";
      moreButton.addEventListener("click", appendBatch, { once: true });
      archive.append(moreButton);
    }
  };
  appendBatch();
  main.append(heading);
  const filters = buildArchiveFilters(columns.querySelector(".leftCol .sidebar-con"), "news");
  main.append(archive);
  const monthSource = source.querySelector(".pagination-links");
  if (monthSource?.querySelector("a[href]")) {
    const navigation = createElement("nav", "md3na-months");
    navigation.setAttribute("aria-label", "Other news archive months");
    navigation.append(createElement("h2", "md3na-section-title", "Other months"));
    Array.from(monthSource.querySelectorAll("a[href]")).forEach((link) => {
      navigation.append(dataAnchor(link.getAttribute("href"), "md3na-month-link", link.textContent.trim()));
    });
    main.append(navigation);
  }
  layout.append(main);
  if (filters) layout.prepend(filters);
  root.append(layout);
  columns.classList.add("md3na-mounted");
  columns.append(root);
}
function rebuildArticleContent() {
  const article = document.querySelector("article.newsitem");
  if (!article || article.dataset.hltvMd3Editorial === "true") return;
  const eventSource = article.querySelector(".author-date-con .event a[href], .news-with-frag-logo a[href]");
  const title = article.querySelector("h1.headline, .news-with-frag-head-container h1, h1");
  const authors = article.querySelectorAll(".article-info .authorName[href]");
  const date = sourceText(article, [".article-info .date", ".news-with-frag-date"]);
  const bodySource = article.querySelector(".newsdsl .newstext-con");
  if (!title || !bodySource) return;
  const columns = article.closest('.colCon');
  const discussionSource = columns?.querySelector('.news-comments-wrapper');
  const root = createElement("div", "md3-article-root");
  root.id = "hltv-md3-article-root";
  const heading = createElement("header", "md3-article-heading");
  if (eventSource) {
    const event = dataAnchor(eventSource.getAttribute("href"), "md3-article-event");
    const logo = sourceImage(eventSource, "img");
    if (logo) appendDataImage(event, logo, "md3-article-event-logo", "");
    event.append(createElement("span", "", eventSource.textContent.replace(/\s+/g, " ").trim() || logo?.alt || "Event"));
    heading.append(event);
  }
  heading.append(createElement("h1", "md3-article-title", title.textContent.replace(/\s+/g, " ").trim()));
  const byline = createElement("div", "md3-article-byline");
  const authorUrls = new Set();
  for (const author of authors) {
    if (authorUrls.has(author.href)) continue;
    if (authorUrls.size) byline.append(" & ");
    byline.append(dataAnchor(author.getAttribute("href"), "md3-article-author", author.textContent.trim()));
    authorUrls.add(author.href);
  }
  if (date) {
    const time = createElement("time", "md3-article-date", date);
    const unix = Number(article.querySelector('.article-info .date [data-unix],.article-info .date[data-unix],.news-with-frag-date[data-unix]')?.getAttribute('data-unix'));
    if (unix > 0) time.dateTime = new Date(unix).toISOString();
    byline.append(time);
  }
  if (byline.childElementCount) heading.append(byline);
  const summarySource = bodySource.querySelector(":scope > .headertext") || article.querySelector('.news-with-frag-head-container .summary-header');
  if (summarySource) heading.append(createElement("p", "md3-article-summary", summarySource.textContent.replace(/\s+/g, " ").trim()));
  const summaryLinks = article.querySelector('.news-with-frag-head-container ul');
  if (summaryLinks) {
    const navigation = renderEditorialNode(summaryLinks);
    if (navigation) { navigation.classList.add('md3a-live-summary'); heading.append(navigation); }
  }
  const commentsLink = article.querySelector('.fragment-jump-to-comments-wrapper[href]');
  if (commentsLink) heading.append(dataAnchor(commentsLink.getAttribute('href'), 'md3-article-author', commentsLink.textContent.trim()));
  const body = createElement("div", "md3-article-body");
  const content = Array.from(bodySource.childNodes).filter(child => child !== summarySource);
  body.append(...renderArticleBlocks(content, renderEditorialNode));
  const discussion = buildArticleDiscussion(discussionSource);
  article.replaceChildren(heading, body);
  article.replaceWith(root);
  root.append(article);
  if (discussion) root.append(discussion);
  article.classList.remove("standard-box");
  article.classList.add("md3-editorial");
  article.dataset.hltvMd3Editorial = "true";
  if (columns) {
    columns.classList.add('md3a-mounted');
    columns.append(root);
  }
  installArticleStyles();
}
export {
  rebuildArticleContent,
  rebuildNewsArchivePage
};
