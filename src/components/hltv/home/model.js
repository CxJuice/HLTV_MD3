import { sourceRowData, sourceHref, sourceText, sourceImage } from "../../../data/source.js";
function collectNewsData(source, { includePhoto = false } = {}) {
  if (!source) return null;
  const data = sourceRowData(source, {
    imageSelector: ".newsflag, .flag",
    imageWidth: 32,
    titleSelectors: [".newstext", ".featured-newstext", ".topic"],
    metaSelectors: [".newstc"]
  });
  data.href = sourceHref(source);
  const metaParts = Array.from(source.querySelectorAll(".newstc > div"), part => part.textContent.trim()).filter(Boolean);
  if (metaParts.length > 1) data.meta = metaParts.join(" · ");
  data.title = sourceText(source, [".newstext", ".featured-newstext"]) || data.title;
  data.description = sourceText(source, [".featured-small-newstext"]);
  data.featured = source.matches(".featured,.breaking-featured");
  data.photo = includePhoto ? sourceImage(source, ".featured-newsimage, picture img, img:not(.newsflag):not(.flag)", 720) : null;
  return data;
}
function collectTeamRows(source) {
  return Array.from(source?.querySelectorAll(".teamrows .teamrow, .teamrows > .teamrow") || []).slice(0, 2).map((row, index) => ({
    id: row.closest("[team1][team2]")?.getAttribute(index ? "team2" : "team1"),
    name: sourceText(row, [".team"]) || row.textContent.replace(/\s+/g, " ").trim(),
    flag: sourceImage(row, ".flag", 32)
  }));
}
function homeMatchState(source) {
  const match = source.querySelector(".teambox") || source;
  if (match.classList.contains("matchover")) return "finished";
  return source.querySelector(".twoRowExtraRow") || match.getAttribute("filteraslive") === "true" ? "live" : "upcoming";
}
export {
  collectNewsData,
  collectTeamRows,
  homeMatchState
};
