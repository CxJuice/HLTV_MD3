import {createListItem} from "../../collections/list-item.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { createList } from "../../collections/list.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
function buildResultRoundHistory(source) {
  const native = source.querySelector(".round-history-con");
  if (!native) return null;
  const teams = Array.from(native.querySelectorAll(".round-history-team-row"));
  const outcomes = teams.map((team) => Array.from(team.querySelectorAll(".round-history-outcome")));
  const rounds = Math.max(0, ...outcomes.flatMap((row) => row.map((image, index) => image.title ? index + 1 : 0)));
  if (!rounds) return null;
  const section = createCard({ tag: "section", className: "md3ms-card", label: void 0 });
  section.append(createElement("h2", "md3ms-title", "Round history"));
  const scroll = createElement("div", "md3ms-round-scroll");
  scroll.tabIndex = 0;
  scroll.setAttribute("role", "region");
  scroll.setAttribute("aria-label", "Round outcomes");
  const list = createList({ tag: "ol", className: "md3ms-rounds" });
  for (let index = 0; index < rounds; index++) {
    const winner = outcomes.findIndex((row) => Boolean(row[index]?.title));
    if (winner < 0) continue;
    const outcome = outcomes[winner][index];
    const item = createListItem({className:"md3ms-round" + (winner ? " is-second" : ""),label:undefined});
    item.dataset.round = String(index + 1);
    const name = teams[winner].querySelector(".round-history-team")?.alt || "Team";
    const method = outcome.getAttribute("src")?.split("/").pop()?.replace(".svg", "").replace(/_/g, " ") || "";
    item.title = "Round " + (index + 1) + ": " + name + " · " + method + " · " + outcome.title;
    item.append(createElement("small", "", "R" + (index + 1)), createElement("strong", "", name));
    const image = sourceImage(outcome, null, 24);
    if (image) appendDataImage(item, image, "", method);
    item.append(createElement("span", "", outcome.title));
    list.append(item);
  }
  scroll.append(list);
  section.append(scroll);
  return section;
}
export {
  buildResultRoundHistory
};
