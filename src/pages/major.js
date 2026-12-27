import { buildMajorField } from "../components/hltv/major/field.js";
import { createPageRoot } from "../layout/page-root.js";
import { pageClearTimeout, pageTimeout } from "../core/resources.js";
import { majorState } from "../components/hltv/major/state.js";
import { normalizeRoutePath } from "../core/routes.js";
import { commitStartupPageRender } from "../core/startup.js";
import { location } from "../core/navigation.js";
import { installMajorPageStyles } from "../components/hltv/major/styles.js";
import { createElement } from "../components/foundation/element.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { dataAnchor } from "../components/navigation/link.js";
import { sourceImage, sourceText } from "../data/source.js";
import { appendDataImage } from "../components/media/image.js";
import { createCard } from "../components/containment/card.js";
import { renderMajorEventFlow } from "../components/hltv/major/event-flow.js";
import { renderMajorWinnerGrid } from "../components/hltv/major/winner-grid.js";
import { buildMajorNews } from "../components/hltv/major/news.js";
import { buildMajorSchedule } from "../components/hltv/major/schedule.js";
import { buildMajorTeam } from "../components/hltv/major/team.js";
import { renderProfileDataNode } from "../components/hltv/profile/data-node.js";
import { createSwissSimulator } from "../components/hltv/event-detail/event-swiss-simulator.js";
import { SWISS_SIMULATOR_SOURCE } from "../components/hltv/event-detail/event-swiss-engine.js";
import { installEventDetailStyles } from "../components/hltv/event-detail/styles.js";
function queueMajorPageRefresh() {
  pageClearTimeout(majorState.majorRefreshTimer);
  majorState.majorRefreshTimer = pageTimeout(() => {
    majorState.majorRefreshTimer = 0;
    const route = normalizeRoutePath(location.pathname);
    if (route === "/major" || route.startsWith("/major/")) {
      rebuildMajorPage();
      commitStartupPageRender();
    }
  }, 120);
}
function rebuildMajorPage() {
  const body = document.body;
  const sourceHeader = body?.querySelector(":scope > .majorBg .majorHeaderSection, :scope > .majorBg .majorPageTeamLeft");
  const sourceNav = body?.querySelector(":scope > .majorBg .majorNavBar");
  const sourceBack = body?.querySelector(":scope > .majorBg .majorBack[href]");
  const sourceContent = body?.querySelector(":scope > .overflow-hidden") || body?.querySelector(":scope > .majorBg");
  if (!body || !sourceHeader || !sourceContent) return;
  const previous = document.getElementById("hltv-md3-major-root");
  if (previous?.querySelector(".md3ed-swiss-simulator-panel")) return;
  previous?.remove();
  installMajorPageStyles();
  const root = createPageRoot("major", "md3-major-root", "Counter-Strike Major coverage", normalizeRoutePath(location.pathname));
  const newsPage = body.querySelector(".majorPageBody .majorPageNewsPageSection");
  const newsTitle = sourceText(newsPage, [":scope > h1"]);
  if (newsPage) root.classList.add("is-news");
  if (sourceNav) {
    const nav = createElement("nav", "md3-major-nav");
    nav.setAttribute("aria-label", "Major coverage sections");
    if (sourceBack) {
      const backHref = safeProfileHref(sourceBack.getAttribute("href"));
      if (backHref) nav.append(dataAnchor(backHref, "md3-major-nav-link md3-major-back-link", sourceBack.textContent.replace(/\s+/g, " ").trim() || "Back to HLTV"));
    }
    Array.from(sourceNav.querySelectorAll("a[href]")).forEach((source) => {
      const href = safeProfileHref(source.getAttribute("href"));
      if (!href) return;
      const link = dataAnchor(href, "md3-major-nav-link", source.textContent.replace(/\s+/g, " ").trim());
      const target = new URL(href, location.href);
      if (target.pathname + target.search + target.hash === location.pathname + location.search + location.hash) link.setAttribute("aria-current", "page");
      nav.append(link);
    });
    const newsHref = body.querySelector(".majorPageNewsSection a[href='/major/news']")?.getAttribute("href");
    if ((newsPage || newsHref) && !nav.querySelector('a[href$="/major/news"]')) {
      const newsLink = dataAnchor(newsHref || "/major/news", "md3-major-nav-link", "News");
      if (newsPage) newsLink.setAttribute("aria-current", "page");
      const overview = nav.querySelector('a[href$="/major"]');
      if (overview) overview.after(newsLink);
      else nav.append(newsLink);
    }
    if (nav.childElementCount) root.append(nav);
  }
  const hero = createElement("header", "md3-major-hero");
  const heroIdentity = createElement("div", "md3-major-identity");
  const logoData = sourceImage(sourceHeader.querySelector(".majorLogo,.majorPageTeamLogo"), null, 180);
  if (logoData) appendDataImage(heroIdentity, logoData, "md3-major-logo", logoData.alt || "Major logo");
  const fieldTitle = sourceText(sourceContent, [".majorPageMatchesSection:has(.teamsGridContainer) > h1"]);
  const title = fieldTitle || newsTitle || sourceText(sourceHeader, ["h1"]) || sourceText(sourceContent, [".majorPageTeamPage .majorPageBigText"]) || document.title.replace(/\s*\|\s*HLTV\.org$/i, "").trim();
  heroIdentity.append(createElement("h1", "md3-major-title", title));
  hero.append(heroIdentity);
  const metrics = Array.from(sourceHeader.querySelectorAll(".majorHeaderInfo")).map((source) => ({
    value: sourceText(source, [".majorHeaderData"]),
    label: sourceText(source, [".majorHeaderMeta"])
  })).filter((item) => item.value || item.label);
  if (metrics.length) {
    const metricList = createElement("div", "md3-major-metrics");
    metrics.forEach((item) => {
      const metric = createElement("div", "md3-major-metric");
      metric.append(createElement("strong", "", item.value || "—"), createElement("span", "", item.label));
      metricList.append(metric);
    });
    hero.append(metricList);
  }
  root.append(hero);
  const timelineSource = sourceHeader.querySelector(".majorHeaderTimeline");
  const timelineEvents = Array.from(timelineSource?.querySelectorAll(".majorHeaderTimelineEvent") || []);
  if (timelineEvents.length) {
    const timeline = createElement("section", "md3-major-timeline");
    timeline.setAttribute("aria-label", "Event stages");
    timelineEvents.forEach((source) => {
      const item = createElement("article", "md3-major-timeline-item");
      const logo = sourceImage(source, ".majorHeaderTimelineEventLogo", 60);
      if (logo) appendDataImage(item, logo, "md3-major-stage-logo", "");
      item.append(createElement("strong", "", sourceText(source, [".majorHeaderTimelineEventName"]) || "Stage"));
      item.append(createElement("span", "", sourceText(source, [".majorHEaderTimelineEventDate"])));
      timeline.append(item);
    });
    root.append(timeline);
  }
  const contentGrid = createElement("div", "md3-major-content");
  const contentNodes = Array.from(body.querySelectorAll(":scope > .majorBg .majorPageBody > *, :scope > .overflow-hidden .majorPageBody > *")).filter((child) => !child.classList.contains("hidden") && !child.matches("script,style,noscript"));
  let pendingTitle = "", openSimulator;
  contentNodes.forEach((source) => {
    if (/^H[123]$/.test(source.tagName)) {
      pendingTitle = source.textContent.replace(/\s+/g, " ").trim();
      return;
    }
    const directHeading = Array.from(source.children).find((child) => /^H[123]$/.test(child.tagName)) || null;
    const title2 = pendingTitle || sourceText(source, [".vrs-header", ":scope > h1", ":scope > h2", ":scope > h3", ".majorPageTitleAndElement > h2", ".majorText > h2"]);
    pendingTitle = "";
    const card = createCard({ tag: "section", className: "md3-major-card", label: void 0 });
    const news = source.matches(".majorPageNewsPageSection,.majorPageNewsSection") ? source :
      source.querySelector(":scope > .majorPageNewsSection:only-child");
    const stories = news && buildMajorNews(news, logoData);
    if (stories) {
      card.classList.add("is-wide", "md3-major-news");
      if (news !== newsPage) {
        const bar = createElement("header", "md3-major-news-header");
        bar.append(createElement("h2", "md3-major-card-title", sourceText(news, [".headerWithLink h2"]) || "News"));
        const all = news.querySelector(".headerWithLink a[href]");
        const href = all && safeProfileHref(all.getAttribute("href"));
        if (href) bar.append(dataAnchor(href, "md3-major-card-action", all.textContent.trim() || "All news"));
        card.append(bar);
      }
      card.setAttribute("aria-label", newsTitle || "Major news");
      card.append(stories);
      contentGrid.append(card);
      return;
    }
    const team = source.matches(".majorPageTeamPageSection") && buildMajorTeam(source);
    if (team) {
      card.classList.add("is-wide");
      card.append(team);
      contentGrid.append(card);
      return;
    }
    if (source.matches(".majorPageMatchesSection") && source.querySelector(".teamsGridContainer .teamBox")) {
      const field = buildMajorField(source);
      if (field) {
        card.classList.add("is-wide");
        card.append(field);
        contentGrid.append(card);
        return;
      }
    }
    const schedule = source.matches(".majorPageMatchesSection") && buildMajorSchedule(source);
    if (schedule) {
      card.classList.add("is-wide");
      card.append(createElement("h2", "md3-major-card-title", title2 || "Matches & Results"), schedule);
      contentGrid.append(card);
      return;
    }
    const trigger = source.matches(SWISS_SIMULATOR_SOURCE) ? source : source.querySelector(SWISS_SIMULATOR_SOURCE);
    if (trigger) {
      installEventDetailStyles();
      card.classList.add("is-wide");
      card.append(createElement("h2", "md3-major-card-title", title2 || "Simulator"));
      const { simulator, open } = createSwissSimulator(card, trigger);
      card.append(simulator);
      contentGrid.append(card);
      openSimulator = open;
      return;
    }
    const eventFlowSource = source.querySelector(".vrs-overview-wrap");
    const winnerGridSource = source.querySelector(".carouselInner");
    const hasMajorHistory = source.classList.contains("majorTextSection") && source.querySelector(".majorText") && source.querySelector(".majorTextGfxContainer");
    if (source.matches(".majorPageFullWidth") || source.querySelector("table") || eventFlowSource || winnerGridSource || hasMajorHistory) card.classList.add("is-wide");
    if (eventFlowSource) card.classList.add("has-event-flow");
    if (winnerGridSource) card.classList.add("has-winner-grid");
    if (hasMajorHistory) card.classList.add("is-history");
    if (title2) {
      card.append(createElement("h2", "md3-major-card-title", title2));
      const action = directHeading?.querySelector("a[href]") || source.querySelector(":scope > a[href]");
      const actionHref = action ? safeProfileHref(action.getAttribute("href")) : "";
      if (actionHref) card.append(dataAnchor(actionHref, "md3-major-card-action", action.textContent.trim() || "Open"));
    }
    const content = eventFlowSource ? renderMajorEventFlow(source) : winnerGridSource ? renderMajorWinnerGrid(source) : renderProfileDataNode(source, { remaining: 3000, images: 256, onSourceChange: queueMajorPageRefresh });
    if (content && directHeading && content.firstElementChild?.tagName === directHeading.tagName) content.firstElementChild.remove();
    else if (content && title2) {
      const duplicateTitle = Array.from(content.querySelectorAll("*")).find((node) => !node.children.length && node.textContent.replace(/\s+/g, " ").trim() === title2);
      duplicateTitle?.remove();
    }
    if (content?.textContent.trim() || content?.querySelector("img,a,button,table")) card.append(content);
    if (card.childElementCount) contentGrid.append(card);
  });
  if (contentGrid.childElementCount) root.append(contentGrid);
  body.classList.add("md3-major-mounted");
  body.insertBefore(root, body.firstChild);
  openSimulator?.();
}
export {
  queueMajorPageRefresh,
  rebuildMajorPage
};
