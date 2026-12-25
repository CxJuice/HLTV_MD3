// Preserve the distinction between site members, authors and player profiles.
const roles = new Map([
  ["userprofile", "community"], ["grid", "community-grid"], ["col", "community-section"],
  ["full-width-col", "community-wide"], ["headline", "community-label"],
  ["scrollable", "community-list"], ["box-item", "community-row"],
  ["sort-options", "community-sort"], ["plus-count", "community-count"],
  ["post", "community-post"], ["spaced", "community-prediction"],
  ["predictions-top", "community-row"], ["predictions-numbers", "prediction-scale"],
  ["predictions-user-number", "prediction-value"], ["author-info-box", "author-info"],
  ["author-realname", "author-name"], ["author-some-wrapper", "author-social"],
  ["article-list-wrapper", "author-list"], ["author-article", "author-story"],
  ["author-article-date", "author-date"]
]);

export function decorateCommunityProfile(source, output) {
  for (const name of source.classList) {
    const role = roles.get(name);
    if (role) output.classList.add("md3x-" + role);
  }
  if (source.matches(".posts > a,.box-item,.author-article")) output.classList.add("md3x-community-entry");
  if (source.matches(".sort-option.active")) output.setAttribute("aria-current", "page");
  if (source.matches(".plus-count")) output.title = "Upvotes";
  if (source.matches(".top-info tr") && source.querySelector(":scope > td.data > img.flag")) {
    output.classList.add("md3-region-label");
  }
  if (source.matches(".author-some-wrapper a[href]") && !source.textContent.trim()) {
    output.textContent = source.title || source.getAttribute("aria-label") || source.hostname.replace(/^www\./, "");
  }
}
