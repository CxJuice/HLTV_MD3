import { safeProfileHref } from "../profile/model.js";
import { sourceHref, sourceImage, sourceText } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
function buildTransferTeamNode(source) {
  const href = safeProfileHref(sourceHref(source));
  const team = href ? dataAnchor(href, "md3t-team") : createElement("span", "md3t-team");
  const image = sourceImage(source, ".transfer-team-logo, img");
  const imageIsPlaceholder = /teamplaceholder/i.test(image?.src || "");
  if (image && !imageIsPlaceholder) appendDataImage(team, image, "md3t-team-logo", image.alt || "");
  const name = sourceText(source, [".transfer-team-no-team", ".transfer-team-name"]) || (imageIsPlaceholder ? "No team" : image?.alt) || "";
  if (name) team.append(createElement("span", "md3t-team-name", name));
  const status = sourceText(source, [".transfer-team-status"]);
  if (status) team.append(createElement("span", "md3t-team-status", status));
  return team;
}
export {
  buildTransferTeamNode
};
