const LAYOUT_TOKENS = Object.freeze({
  gap: 22,
  mainBasis: 620,
  asideBasis: 320,
  asideMin: 270,
  stackAt: 1e3,
  detailStackAt: 1100,
  mobileAt: 720,
  homeGap: 28
});
const CONTENT_ASIDE_LAYOUTS = Object.freeze([
  ["players", "md3p", "md3p-aside"],
  ["forums", "md3f", "md3f-aside"],
  ["forum-subpage", "md3fs", "md3e-support"],
  ["stats-listing", "md3sl", "md3sl-aside"],
  ["events-archive", "md3ea", "md3ea-aside"],
  ["events", "md3e", "md3e-aside"],
  ["match-detail", "md3md", "md3md-side", LAYOUT_TOKENS.detailStackAt],
  ["transfers", "md3t", "md3t-aside"],
  ["generic", "md3x", "md3x-aside"],
  ["galleries", "md3g", "md3-archive-filters"],
  ["gallery-album", "md3ga", "md3ga-aside"],
  ["news-archive", "md3na", "md3-archive-filters"]
].map(([root, prefix, aside, stackAt = LAYOUT_TOKENS.stackAt]) => Object.freeze({
  rootId: `hltv-md3-${root}-root`,
  container: `#hltv-md3-${root}-root .${prefix}-layout`,
  main: `.${prefix}-main`,
  aside: `.${aside}`,
  stackAt
})));
const GRID_ASIDE_LAYOUTS = Object.freeze([
  Object.freeze({
    rootId: "hltv-md3-event-detail-root",
    container: "#hltv-md3-event-detail-root .md3ed-content",
    stackAt: LAYOUT_TOKENS.stackAt
  })
]);
function gridAsideCss() {
  return GRID_ASIDE_LAYOUTS.map((layout) => `
${layout.container} {
  display:grid;grid-template-columns:minmax(0,1fr) var(--md3-layout-aside-basis);
  align-items:start;gap:var(--md3-layout-gap);min-width:0;
}
@media(max-width:${layout.stackAt}px) {
  ${layout.container} {grid-template-columns:minmax(0,1fr)}
}`).join("\n");
}
function contentAsideCss() {
  const layouts = CONTENT_ASIDE_LAYOUTS;
  const selectors = (role) => layouts.map((item) => role ? `${item.container}>${item[role]}` : item.container).join(",\n");
  return `
${selectors()} {
  display:flex!important;flex-wrap:wrap;align-items:flex-start;
  gap:var(--md3-layout-gap);min-width:0;
}
${selectors("main")} {flex:1 1 var(--md3-layout-main-basis);min-width:0;max-width:100%}
${selectors("aside")} {flex:0 1 var(--md3-layout-aside-basis);min-width:min(100%,var(--md3-layout-aside-min));max-width:100%}
${[...new Set(layouts.map((item) => item.stackAt))].map((width) => `
@media(max-width:${width}px) {
  ${layouts.filter((item) => item.stackAt === width).map((item) => `${item.container}>*`).join(",\n")}
    {flex-basis:100%;min-width:0}
}`).join("\n")}`;
}
export {
  CONTENT_ASIDE_LAYOUTS,
  GRID_ASIDE_LAYOUTS,
  LAYOUT_TOKENS,
  contentAsideCss,
  gridAsideCss
};
