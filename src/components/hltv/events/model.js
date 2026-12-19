import { sourceImage, sourceText } from "../../../data/source.js";
function collectEventCardData(source) {
  if (!source) return null;
  const anchor = source.matches?.("a[href]") ? source : source.querySelector("a[href]");
  const big = source.classList.contains("big-event");
  const details = source.querySelector(".eventDetails");
  const logo = sourceImage(source, ".logo.day-only, .logo:not(.night-only), .logo");
  const name = sourceText(source, [".big-event-name", ".event-name-small .text-ellipsis", ".event-name-small", ".event-col .text-ellipsis"]);
  const firstValues = Array.from(source.querySelectorAll(".additional-info tr:first-child td, .table tr:first-child td"));
  const values = Array.from(source.querySelectorAll(".additional-info tr:first-child td.col-value, .table tr:first-child td.col-value"));
  const prizeCell = big ? values[1] : values.find((cell) => cell.classList.contains("prizePoolEllipsis")) || values[2];
  const teamCountCell = big ? values[2] : values.find((cell) => cell.classList.contains("small-col") && !cell.classList.contains("prizePoolEllipsis") && !cell.classList.contains("gtSmartphone-only"));
  const dateParts = Array.from(source.querySelectorAll(".eventDetails [data-unix], .additional-info [data-unix]")).map((node) => node.textContent?.replace(/\s+/g, " ").trim() || "").filter(Boolean);
  const date = dateParts.length > 1 ? dateParts[0] + " – " + dateParts[dateParts.length - 1] : dateParts[0] || sourceText(source, [".additional-info .col-date"]);
  const teamLogos = Array.from(source.querySelectorAll(".top-team-logos .small-team-logo:not(.night-only)")).map((image) => sourceImage(image)).filter(Boolean);
  const bannerSource = source.querySelector('img.event-header');
  const banner = sourceImage(bannerSource, undefined, 1000);
  if (banner) {
    // Reserve the native banner shape before lazy downloads finish.
    banner.width = bannerSource.naturalWidth || Number(bannerSource.getAttribute('width')) || 1276;
    banner.height = bannerSource.naturalHeight || Number(bannerSource.getAttribute('height')) || 312;
  }
  return {
    href: anchor?.getAttribute("href") || "",
    name: name || logo?.alt || "",
    logo,
    date,
    location: sourceText(source, [".big-event-location", ".smallCountry .col-desc"]).replace(/\s*\|\s*$/, ''),
    flag: sourceImage(source, '.location-top-teams .flag,.smallCountry .flag'),
    prize: prizeCell?.textContent?.replace(/\s+/g, " ").trim() || "",
    teamCount: teamCountCell?.textContent?.replace(/\s+/g, " ").trim() || "",
    format: big ? sourceText(source, [".lan-marker"]) : firstValues[3]?.textContent?.replace(/\s+/g, " ").trim() || sourceText(source, [".event-type", ".lan-marker"]),
    banner,
    prizeBreakdown: Array.from(source.querySelectorAll('.moneyShare-row')).map(row => row.textContent.replace(/\s+/g, ' ').trim()).join(' · '),
    teamLogos,
    big
  };
}
export {
  collectEventCardData
};
