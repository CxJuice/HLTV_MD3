import { sourceImage, sourceText } from "../../../data/source.js";
function collectResultData(source) {
  const anchor = source?.matches?.('a[href*="/matches/"]') ? source : source?.querySelector('a[href*="/matches/"]');
  const teams = Array.from(source?.querySelectorAll(".team-cell") || []).slice(0, 2).map((cell) => {
    const team = cell.querySelector(".team");
    return {
      name: team?.textContent?.replace(/\s+/g, " ").trim() || "",
      logo: sourceImage(cell, ".team-logo.day-only, .team-logo:not(.night-only), .team-logo"),
      won: Boolean(team?.classList.contains("team-won"))
    };
  });
  const event = source?.querySelector(".event");
  const stars = source?.querySelectorAll(".stars .star").length || 0;
  return {
    href: anchor?.getAttribute("href") || "",
    teams,
    score: source?.querySelector(".result-score")?.textContent?.replace(/\s+/g, " ").trim() || "",
    event: sourceText(event, [".event-name"]) || sourceText(source, [".event-name"]),
    eventLogo: sourceImage(event, ".event-logo.day-only, .event-logo:not(.night-only), .event-logo"),
    format: sourceText(source, [".map-text", ".map"]),
    stars
  };
}
export {
  collectResultData
};
