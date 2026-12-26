import { createPageRoot } from "../layout/page-root.js";
import { buildHomeFeaturedEvent } from "../components/hltv/home/featured-event.js";
import { installRebuiltHomeStyles } from "../components/hltv/home/styles.js";
import { dataAnchor } from "../components/navigation/link.js";
import { buildModule } from "../components/hltv/module.js";
import { installMatchBadges } from "../components/hltv/home/match-badges.js";
import { installHomeMatchUpdates } from "../components/hltv/home/match-updates.js";
import { buildHomeColumns } from "../layout/home.js";
import { installHomeResponsiveActions } from "../components/hltv/home/responsive-actions.js";
import { installHomeImageFallbacks } from "../components/hltv/home/image-fallbacks.js";
import { collectHomeNews, appendHomeHero, appendHomeNews } from "../components/hltv/home/news.js";
import { appendHomeSupport } from "../components/hltv/home/support.js";

export function rebuildHomeContent() {
  const grid = document.querySelector(".colCon");
  const index = document.querySelector(".contentCol .index");
  if (!grid || !index) return;
  document.getElementById("hltv-md3-home-root")?.remove();
  grid.classList.add("md3-home-mounted");
  installRebuiltHomeStyles();
  const root = createPageRoot("home", "md3-home-data", "HLTV Counter-Strike overview");
  const main = document.createDocumentFragment();
  const support = document.createDocumentFragment();
  const eventHub = document.querySelector(".contentCol .event-hub");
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
  const news = collectHomeNews(index);
  appendHomeHero(main, index, news);
  const matchSources = Array.from(document.querySelectorAll(".rightCol aside .hotmatch-box"));
  const matchModule = buildModule("Today's matches", "/matches", "All matches", "md3n-match-module");
  const badges = installMatchBadges(root);
  const matchEngine = installHomeMatchUpdates(root, matchModule, matchSources, badges);
  main.append(matchModule.section);
  appendHomeNews(main, index, news);
  appendHomeSupport(support, badges);
  buildHomeColumns({ root, main, support });
  root.append(matchEngine);
  grid.replaceChildren(root);
  root.querySelectorAll(".md3n-news-grid .md3n-row-title").forEach((title) => {
    title.title = title.textContent;
  });
  installHomeResponsiveActions(root);
  installHomeImageFallbacks(root);
}
