import { safeProfileHref } from "../profile/model.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildVrsInviteCard(source) {
  const href = safeProfileHref(source.getAttribute("href"));
  if (!href) return null;
  const name = sourceText(source, [".ranking-vrs-event-header"]) || "Upcoming event";
  const card = dataAnchor(href, "md3v-event-card");
  const identity = createElement("div", "md3v-event-identity");
  const logo = sourceImage(source, ".ranking-vrs-event-logo img", 96);
  if (logo) appendDataImage(identity, logo, "md3v-event-logo", name);
  const copy = createElement("div", "md3v-event-copy");
  copy.append(createElement("h3", "md3v-event-name", name));
  const inviteCount = sourceText(source, [".ranking-vrs-logo-wrapper .ranking-grey"]);
  if (inviteCount) copy.append(createElement("span", "md3v-event-invite-count", inviteCount));
  identity.append(copy);
  card.append(identity);
  const spots = Array.from(source.querySelectorAll(".ranking-vrs-event-spots-counts .rank-count"));
  const allocation = createElement("div", "md3v-allocation");
  spots.forEach((sourceSpot) => {
    const count = sourceText(sourceSpot, [".count"]);
    const region = Array.from(sourceSpot.children).find((child) => !child.classList.contains("count"))?.textContent?.trim() || "";
    if (!count || !region) return;
    const pill = createElement("span", "md3v-allocation-pill");
    pill.append(createElement("strong", "", count), createElement("span", "", region));
    allocation.append(pill);
  });
  if (allocation.childElementCount) card.append(allocation);
  else if (!/no invites/i.test(inviteCount)) card.append(createElement("span", "md3v-no-invites", "No invites announced yet"));
  const date = sourceText(source, [".ranking-vrs-event-date"]);
  const dateCard = createElement("span", "md3v-event-date");
  dateCard.append(createElement("strong", "", date || "TBA"), createElement("span", "", "Invite date"));
  card.append(dateCard);
  card.setAttribute("aria-label", name + (date ? ", invite date " + date : ""));
  return card;
}
export {
  buildVrsInviteCard
};
