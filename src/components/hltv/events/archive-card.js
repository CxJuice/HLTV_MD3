import { collectEventCardData } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
function buildEventsArchiveCard(source) {
  const data = collectEventCardData(source);
  if (!data?.href || !data.name) return null;
  const card = dataAnchor(data.href, "md3ea-event-card");
  if (data.logo) appendDataImage(card, data.logo, "md3ea-event-logo", "");
  const copy = createElement("span", "md3ea-event-copy");
  copy.append(createElement("strong", "md3ea-event-name", data.name));
  const meta = [data.location, data.date].filter(Boolean).join(" · ");
  if (meta) copy.append(createElement("span", "md3ea-event-meta", meta));
  const facts = createElement("span", "md3ea-event-facts");
  if (data.teamCount) facts.append(createElement("span", "", data.teamCount + " teams"));
  if (data.prize) facts.append(createElement("span", "", data.prize));
  if (data.format) facts.append(createElement("span", "is-format", data.format));
  if (facts.childElementCount) copy.append(facts);
  card.append(copy);
  return card;
}
export {
  buildEventsArchiveCard
};
