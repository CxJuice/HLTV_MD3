import { collectEventCardData } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
function buildOngoingEventCard(source) {
  const data = collectEventCardData(source);
  if (!data?.href || !data.name) return null;
  const card = dataAnchor(data.href, "md3e-ongoing-card");
  if (data.logo) appendDataImage(card, data.logo, "md3e-event-logo", "");
  const copy = createElement("span", "md3e-event-copy");
  copy.append(createElement("strong", "md3e-event-name", data.name));
  const meta = [data.format, data.date].filter(Boolean).join(" · ");
  if (meta) copy.append(createElement("span", "md3e-event-meta", meta));
  if (data.teamLogos.length) {
    const teams = createElement("span", "md3e-event-teams");
    data.teamLogos.forEach((team) => appendDataImage(teams, team, "md3e-team-logo", team.alt || ""));
    copy.append(teams);
  }
  card.append(copy);
  return card;
}
export {
  buildOngoingEventCard
};
