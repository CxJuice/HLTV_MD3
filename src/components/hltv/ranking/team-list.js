import { createCard } from "../../containment/card.js";
import { createPillAction } from "../../actions/button.js";
import { buildRankingTeamCard } from "./team-card.js";
import { normalizeRoutePath } from "../../../core/routes.js";
import { location } from "../../../core/navigation.js";
import { pageFrame, pageListen } from "../../../core/resources.js";

export function appendTeamList(main, rowSources, valveRanking) {
  const list = createCard({ tag: "section", className: "md3r-list-card", label: void 0 });
  list.setAttribute("aria-label", "Team rankings");
  let rowCursor = 0;
  const teamId = valveRanking ? new URLSearchParams(location.search).get('teamId')
    : normalizeRoutePath(location.pathname).match(/^\/ranking\/teams\/\d{4}\/[a-z]+\/\d{1,2}\/(\d+)$/i)?.[1];
  const targetIndex = /^\d+$/.test(teamId) ? rowSources.findIndex(row =>
    row.querySelector('.moreLink[href*="/team/"]')?.pathname.split('/')[2] === teamId
  ) : -1;
  const moreRows = createPillAction({ label: "Show more teams", className: "md3r-more", primary: false, compact: false });
  moreRows.type = "button";
  const appendRankingBatch = () => {
    const end = Math.min(Math.max(rowCursor + 50, targetIndex + 1), rowSources.length);
    const batch = document.createDocumentFragment();
    for (; rowCursor < end; rowCursor += 1) {
      const row = buildRankingTeamCard(rowSources[rowCursor], rowCursor === targetIndex);
      if (row) batch.append(row);
    }
    list.append(batch);
    const remaining = rowSources.length - rowCursor;
    moreRows.textContent = remaining ? "Show more teams (" + remaining + ")" : "All teams shown";
    moreRows.disabled = remaining === 0;
    moreRows.hidden = remaining === 0;
  };
  moreRows.addEventListener("click", appendRankingBatch);
  appendRankingBatch();
  main.append(list);
  if (rowCursor < rowSources.length) main.append(moreRows);
  return list;
}

export function trackRankingTarget(list) {
  const target = list.querySelector('.md3r-team-card.is-target');
  if (!target || location.hash) return;
  const center = () => {
    if (target.isConnected) target.scrollIntoView({ block: 'center', behavior: 'instant' });
  };
  // SPA navigation sets its scroll position after the page builder runs.
  target.dataset.md3InitialTarget = 'true';
  if (document.documentElement.dataset.hltvMd3SpaPhase !== 'render') pageFrame(center);
  // Keep a visible team on screen across the mobile breakpoint, without
  // dragging readers back after they have moved on to another team.
  const mobile = window.matchMedia('(max-width: 720px)');
  let compact = mobile.matches;
  let inView = true;
  let repositioning = false;
  pageListen(window, 'scroll', () => {
    // Chrome can clamp scrollY to the shorter desktop list before the
    // breakpoint change event. Ignore that intermediate position.
    if (repositioning || mobile.matches !== compact) return;
    const rect = target.getBoundingClientRect();
    inView = rect.bottom > 64 && rect.top < window.innerHeight - 64;
  }, { passive: true });
  pageListen(mobile, 'change', () => {
    compact = mobile.matches;
    if (!inView) return;
    repositioning = true;
    pageFrame(() => {
      // Wait for the new row heights before positioning the list.
      pageFrame(() => {
        center();
        repositioning = false;
      });
    });
  });
}
