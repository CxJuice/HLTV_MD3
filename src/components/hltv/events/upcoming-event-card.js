import { collectEventCardData } from "./model.js";
import { dataAnchor } from "../../navigation/link.js";
import { appendDataImage } from "../../media/image.js";
import { createElement } from "../../foundation/element.js";
import { createEditorialMedia } from '../../media/editorial-media.js';
function buildUpcomingEventCard(source) {
  const data = collectEventCardData(source);
  if (!data?.href || !data.name) return null;
  const card = dataAnchor(data.href, "md3e-upcoming-card" + (data.big ? " is-featured" : ""));
  const banner = createEditorialMedia(data.banner, { className: 'md3e-event-banner', alt: '', loading: 'lazy' });
  if (data.big && banner) card.append(banner);
  else if (data.logo) appendDataImage(card, data.logo, "md3e-event-logo", "");
  const copy = createElement("span", "md3e-upcoming-copy");
  copy.append(createElement("strong", "md3e-event-name", data.name));
  if (data.location || data.flag) {
    const location = createElement('span', 'md3e-event-location');
    if (data.flag) appendDataImage(location, data.flag, 'md3e-event-flag', data.flag.alt);
    if (data.location) location.append(createElement('span', '', data.location));
    copy.append(location);
  }
  if (data.big && data.teamLogos.length) {
    const teams = createElement('span', 'md3e-event-teams'); teams.setAttribute('aria-label', 'Attending teams');
    data.teamLogos.forEach(team => appendDataImage(teams, team, 'md3e-team-logo', team.alt));
    copy.append(teams);
  }
  const facts = createElement('dl', 'md3e-event-details');
  for (const [label, value] of [['Date', data.date], ['Prize', data.prize], ['Teams', data.teamCount]]) {
    if (!value) continue;
    const fact = createElement('div');
    fact.append(createElement('dt', '', label), createElement('dd', '', value));
    if (label === 'Prize' && data.prizeBreakdown) fact.title = data.prizeBreakdown;
    facts.append(fact);
  }
  if (facts.childElementCount) copy.append(facts);
  if (data.format) copy.append(createElement('span', 'md3e-event-type', data.format));
  card.append(copy);
  return card;
}
export {
  buildUpcomingEventCard
};
