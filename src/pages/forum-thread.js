import { buildDiscussion } from "../components/hltv/discussion/index.js";
import { createStatus } from "../components/communication/status.js";
import { installForumSubpageStyles } from "../components/hltv/forum-thread/styles.js";
import { createElement } from "../components/foundation/element.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { dataAnchor } from "../components/navigation/link.js";
import { createNativeControl } from "../components/inputs/native-control.js";
import { createPillAction, createActionLink } from "../components/actions/button.js";
import { createCard } from "../components/containment/card.js";
import { sourceText, sourceImage } from "../data/source.js";
import { appendDataImage } from "../components/media/image.js";
import { renderProfileDataNode } from "../components/hltv/profile/data-node.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { PageMutationObserver } from "../core/resources.js";

function buildThreadVote(source) {
  const button = createNativeButton({ className: "md3fs-upvotes" });
  const sync = () => {
    const count = source.dataset.plusCount || "0";
    button.textContent = "+ " + count;
    button.disabled = source.classList.contains("disable") || source.getAttribute("aria-disabled") === "true";
    button.setAttribute("aria-label", (button.disabled ? "Thread upvotes" : "Upvote thread") + ", " + count);
  };
  sync();
  new PageMutationObserver(sync).observe(source, { attributes: true, attributeFilter: ["data-plus-count", "class", "aria-disabled"] });
  button.addEventListener("click", () => source.click());
  return button;
}

function rebuildForumSubpage() {
  const columns = document.querySelector(".colCon");
  if (!columns || columns.querySelector("#hltv-md3-forum-subpage-root")) return;
  const categorySource = document.querySelector(".contentCol .forumthreads");
  const threadSource = document.querySelector(".contentCol .forumthread");
  if (!categorySource && !threadSource) return;
  installForumSubpageStyles();
  const root = createElement("main", "md3fs-root");
  root.id = "hltv-md3-forum-subpage-root";
  root.dataset.hltvMd3Route = normalizeRoutePath(location.pathname);
  root.setAttribute("aria-label", threadSource ? "HLTV forum thread" : "HLTV forum category");
  const layout = createElement("div", "md3fs-layout");
  const main = createElement("div", "md3fs-main");
  if (categorySource) {
    const title = Array.from(categorySource.querySelectorAll(".standard-headline")).at(-1)?.textContent.replace(/\s+/g, " ").trim() || "Forum topics";
    const heading = createElement("header", "md3fs-heading");
    const breadcrumbs = createElement("nav", "md3fs-breadcrumbs");
    breadcrumbs.setAttribute("aria-label", "Forum breadcrumb");
    Array.from(categorySource.querySelectorAll(".standard-headline a[href]")).forEach((sourceLink) => {
      breadcrumbs.append(dataAnchor(sourceLink.getAttribute("href"), "md3fs-crumb", sourceLink.textContent.trim()));
    });
    if (breadcrumbs.childElementCount) heading.append(breadcrumbs);
    heading.append(createElement("h1", "md3fs-title", title));
    main.append(heading);
    const sourceForm = categorySource.querySelector("form.forum-search-box");
    if (sourceForm) {
      const search = createElement("form", "md3fs-search");
      search.action = sourceForm.getAttribute("action") || "/forums/search";
      search.method = sourceForm.getAttribute("method") || "get";
      const querySource = sourceForm.querySelector('input[name="query"]');
      const query = createNativeControl({ tag: "input", className: "md3fs-search-input", label: void 0 });
      query.type = "search";
      query.name = querySource?.name || "query";
      query.placeholder = querySource?.placeholder || "Search this forum";
      query.setAttribute("aria-label", query.placeholder);
      search.append(query);
      Array.from(sourceForm.querySelectorAll('input[type="hidden"][name]')).forEach((sourceHidden) => {
        const hidden = createNativeControl({ tag: "input", className: "", label: void 0 });
        hidden.type = "hidden";
        hidden.name = sourceHidden.name;
        hidden.value = sourceHidden.value;
        search.append(hidden);
      });
      const submit = createPillAction({ label: "Search", className: "md3fs-search-submit", primary: true, compact: false });
      submit.type = "submit";
      search.append(submit);
      main.append(search);
    }
    const table = categorySource.querySelector("table");
    const topicSources = Array.from(table?.querySelectorAll("tr.tablerow") || []);
    const topicCard = createCard({ tag: "section", className: "md3fs-card", label: void 0 });
    topicCard.append(createElement("h2", "md3fs-card-title", "Topics"));
    const list = createElement("div", "md3fs-topic-list");
    topicSources.forEach((sourceRow) => {
      const titleLink = sourceRow.querySelector(".name a[href]");
      if (!titleLink) return;
      const row = createElement("article", "md3fs-topic-row");
      if (sourceRow.classList.contains("sticky-thread")) row.classList.add("is-sticky");
      const copy = createElement("div", "md3fs-topic-copy");
      if (sourceRow.classList.contains("sticky-thread")) copy.append(createElement("span", "md3fs-sticky-label", "Pinned"));
      copy.append(dataAnchor(titleLink.getAttribute("href"), "md3fs-topic-link", titleLink.textContent.replace(/\s+/g, " ").trim()));
      const authorSource = sourceRow.querySelector(".author a[href]");
      if (authorSource) copy.append(dataAnchor(authorSource.getAttribute("href"), "md3fs-topic-author", authorSource.textContent.trim()));
      row.append(copy);
      const replies = sourceText(sourceRow, [".replies"]) || "0";
      row.append(createElement("span", "md3fs-topic-replies", replies + (replies === "1" ? " reply" : " replies")));
      const full = sourceText(sourceRow, [".activity .gtSmartphone-only", ".activity .smartphone-only", ".activity"]);
      const short = sourceText(sourceRow, [".activity .smartphone-only"]) || full;
      const activity = createElement("span", "md3fs-topic-activity");
      activity.title = full;
      activity.append(createElement("span", "md3fs-activity-full", full), createElement("span", "md3fs-activity-short", short));
      row.append(activity);
      list.append(row);
    });
    if (!list.childElementCount) list.append(createStatus({tag:"p",className:"md3fs-empty",label:"No topics are available in this category.",kind:"status"}));
    topicCard.append(list);
    main.append(topicCard);
    const older = categorySource.querySelector(".clearfix a[href]");
    if (older) {
      const paging = createElement("nav", "md3fs-paging");
      paging.setAttribute("aria-label", "Forum topic pages");
      paging.append(createActionLink(older.getAttribute("href"), "md3fs-page-link", older.textContent.replace(/\s+/g, " ").trim(), { primary: false, compact: false }));
      main.append(paging);
    }
  } else {
    const title = Array.from(threadSource.querySelectorAll(".standard-headline")).at(-1)?.textContent.replace(/\s+/g, " ").trim() || "Forum thread";
    const heading = createElement("header", "md3fs-heading");
    const breadcrumbs = createElement("nav", "md3fs-breadcrumbs");
    breadcrumbs.setAttribute("aria-label", "Forum breadcrumb");
    Array.from(threadSource.querySelectorAll(".clearfix.text-ellipsis a[href]")).forEach((sourceLink) => {
      breadcrumbs.append(dataAnchor(sourceLink.getAttribute("href"), "md3fs-crumb", sourceLink.textContent.trim()));
    });
    if (breadcrumbs.childElementCount) heading.append(breadcrumbs);
    heading.append(createElement("h1", "md3fs-title", title));
    const lastComment = threadSource.querySelector(".last-comment-button[href]");
    if (lastComment) heading.append(dataAnchor(lastComment.getAttribute("href"), "md3fs-last-comment", lastComment.textContent.replace(/\s+/g, " ").trim()));
    main.append(heading);
    const opening = threadSource.querySelector(".standard-box");
    if (opening) {
      const opener = createCard({ tag: "article", className: "md3fs-opening md3fs-card", label: void 0 });
      const openingHead = opening.querySelector(".forum-topbar");
      const openingAuthor = openingHead?.querySelector(".authorAnchor");
      const openingMeta = createElement("div", "md3fs-post-head");
      const openingFlag = sourceImage(openingHead, ".flag", 32);
      if (openingFlag) appendDataImage(openingMeta, openingFlag, "md3fs-flag", openingFlag.alt || "");
      if (openingAuthor) openingMeta.append(dataAnchor(openingAuthor.getAttribute("href"), "md3fs-author", openingAuthor.textContent.trim()));
      for (const favorite of openingHead?.querySelectorAll(".fan-con a[href]") || []) {
        const name = favorite.textContent.trim() || favorite.querySelector("img")?.alt;
        if (name) openingMeta.append(dataAnchor(favorite.getAttribute("href"), "md3fs-author", "♥ " + name));
      }
      const openingTime = sourceText(opening, [".forum-bottombar .time"]);
      if (openingTime) openingMeta.append(createElement("time", "md3fs-time", openingTime));
      const vote = opening.querySelector(".forum-bottombar .plus-button[data-plus-count]");
      if (vote) openingMeta.append(buildThreadVote(vote));
      opener.append(openingMeta);
      const openingBodySource = opening.querySelector(".forum-middle");
      const openingBody = createElement("div", "md3fs-post-body");
      const openingRendered = renderProfileDataNode(openingBodySource, { remaining: 120, images: 6 });
      if (openingRendered) openingBody.append(openingRendered);
      if (openingBody.childNodes.length) opener.append(openingBody);
      main.append(opener);
    }
    const repliesSource = threadSource.parentElement?.querySelector(".forum.no-promode");
    const discussion = buildDiscussion(repliesSource, { id: 'hltv-md3-forum-discussion' });
    if (discussion) main.append(discussion);
  }
  layout.append(main);
  root.append(layout);
  columns.classList.add("md3fs-mounted");
  columns.append(root);
}
export {
  rebuildForumSubpage
};
