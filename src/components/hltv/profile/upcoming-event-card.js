import { safeProfileHref } from "./model.js";
import { isDark } from "../../../core/theme.js";
import { sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildProfileUpcomingEventCard(source) {
  const href = safeProfileHref(source?.getAttribute("href"));
  if (!href) return null;
  const title = source.querySelector(".eventbox-eventname")?.textContent.replace(/\s+/g, " ").trim() || source.querySelector(".eventbox-info")?.textContent.replace(/\s+/g, " ").trim() || source.textContent.replace(/\s+/g, " ").trim();
  if (!title) return null;
  const logoSelector = isDark() ? ".eventbox-eventlogo img.night-only" : ".eventbox-eventlogo img.day-only";
  const logoData = sourceImage(source, logoSelector, 48) || sourceImage(source, ".eventbox-eventlogo img", 48);
  const date = source.querySelector(".eventbox-date")?.textContent.replace(/\s+/g, " ").trim() || "";
  const teams = Array.from(source.querySelectorAll(".eventbox-teams-attending img.small-team-logo")).map((image) => sourceImage(image, null, 24)).filter((image) => image?.src);
  const card = dataAnchor(href, "md3p-data-link md3p-event-card md3p-upcoming-event-card");
  card.setAttribute("aria-label", [title, date, teams.length ? `${teams.length} teams attending` : ""].filter(Boolean).join(", "));
  const logo = createElement("span", "md3p-upcoming-event-logo");
  if (logoData) appendDataImage(logo, logoData, "md3p-upcoming-event-logo-image", title);
  const details = createElement("span", "md3p-upcoming-event-details");
  details.append(createElement("strong", "md3p-upcoming-event-title", title));
  if (date) details.append(createElement("span", "md3p-upcoming-event-date", date));
  const teamStrip = createElement("span", "md3p-upcoming-event-teams");
  if (teams.length) {
    teamStrip.setAttribute("role", "list");
    teamStrip.setAttribute("aria-label", `Teams attending ${title}`);
    teams.forEach((team) => {
      const item = createElement("span", "md3p-upcoming-team-chip");
      item.setAttribute("role", "listitem");
      item.title = team.title || team.alt || "";
      appendDataImage(item, team, "md3p-upcoming-team-logo", team.alt || team.title || "Team");
      teamStrip.append(item);
    });
  }
  card.append(logo, details);
  if (teams.length) card.append(teamStrip);
  return card;
}
export {
  buildProfileUpcomingEventCard
};
