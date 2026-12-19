import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { installHallOfFameStyles } from "../components/hltv/hall-of-fame/styles.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { createCard } from "../components/containment/card.js";
import { safeProfileHref } from "../components/hltv/profile/model.js";
import { appendDataImage } from "../components/media/image.js";
function rebuildHallOfFamePage() {
  const route = normalizeRoutePath(location.pathname);
  const columns = document.querySelector(".colCon");
  const sourceColumn = columns?.querySelector(":scope > .contentCol") || document.querySelector(".contentCol");
  const source = sourceColumn?.querySelector(".hallOfFame-container");
  if (!columns || !source || document.getElementById("hltv-md3-hall-of-fame-root")) return;
  installHallOfFameStyles();
  const root = createElement("main", "md3hof-root");
  root.id = "hltv-md3-hall-of-fame-root";
  root.dataset.hltvMd3Route = route;
  root.setAttribute("aria-label", "HLTV Hall of Fame");
  const intro = createElement("header", "md3hof-hero");
  intro.append(createElement("h1", "md3hof-title", "Hall of Fame"));
  const description = sourceText(source, [".hof-text"]);
  if (description) intro.append(createElement("p", "md3hof-description", description));
  root.append(intro);
  const yearGrid = createElement("div", "md3hof-year-grid");
  Array.from(source.querySelectorAll(".hof-inductees-section")).forEach((yearSource) => {
    const year = sourceText(yearSource, [".hof-title"]) || "Inductees";
    const yearCard = createCard({ tag: "section", className: "md3hof-year-card", label: void 0 });
    yearCard.append(createElement("h2", "md3hof-year-title", year));
    const people = createElement("div", "md3hof-people-grid");
    Array.from(yearSource.querySelectorAll(".hof-inductee-banner")).forEach((personSource) => {
      const nickname = sourceText(personSource, [".banner-nick"]) || "Hall of Fame member";
      const realName = sourceText(personSource, [".inductee-country"]);
      const href = safeProfileHref(personSource.getAttribute("href"));
      const person = createElement(href ? "a" : "article", "md3hof-person");
      if (href) person.href = href;
      const art = createElement("span", "md3hof-person-art");
      const portraitData = sourceImage(personSource, ".img-controller img, img", 260);
      if (portraitData) appendDataImage(art, portraitData, "md3hof-person-photo", nickname);
      const copy = createElement("span", "md3hof-person-copy");
      copy.append(createElement("strong", "md3hof-person-nickname", nickname));
      if (realName) copy.append(createElement("span", "md3hof-person-real-name", realName));
      person.append(art, copy);
      people.append(person);
    });
    if (people.childElementCount) {
      yearCard.append(people);
      yearGrid.append(yearCard);
    }
  });
  if (yearGrid.childElementCount) root.append(yearGrid);
  columns.classList.add("md3hof-mounted");
  columns.append(root);
}
export {
  rebuildHallOfFamePage
};
