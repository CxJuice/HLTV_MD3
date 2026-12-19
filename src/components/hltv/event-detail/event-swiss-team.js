import { createMaterialListItem } from "../../collections/list-item.js";
import { appendDataImage } from "../../media/image.js";

export function createSwissOutcomeTeam(name, image) {
  const item = createMaterialListItem({ className: "md3ed-flow-team", headline: name });
  if (name === "TBD") item.classList.add("is-pending");
  else {
    const logo = appendDataImage(item, image, "md3ed-flow-logo", "");
    if (logo) logo.slot = "start";
  }
  return item;
}
