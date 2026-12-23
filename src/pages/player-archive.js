import { createElement } from "../components/foundation/element.js";
import { sourceText, sourceImage } from "../data/source.js";
import { dataAnchor } from "../components/navigation/link.js";
import { location } from "../core/navigation.js";
import { appendDataImage, setPlayerCountry } from "../components/media/image.js";
import { playerPagination } from "../components/hltv/player-pagination.js";
import { normalizeRoutePath } from "../core/routes.js";
import { installPlayerArchiveStyles } from "../components/hltv/player-archive/styles.js";
function rebuildPlayerArchive() {
  const grid = document.querySelector(".colCon");
  const source = document.querySelector(".contentCol .players-archive");
  if (!grid || !source || document.getElementById("hltv-md3-players-root")) return;
  const sourceRows = Array.from(source.querySelectorAll(".players-archive-grid > .players-archive-box"));
  if (!sourceRows.length && !source.querySelector(".players-archive-navigation")) return;
  const root = createElement("main", "md3-players-root");
  root.id = "hltv-md3-players-root";
  root.setAttribute("aria-label", "Counter-Strike player directory");
  const layout = createElement("div", "md3p-layout");
  const main = createElement("div", "md3p-main");
  const intro = createElement("section", "md3p-intro");
  const titleRow = createElement("div", "md3p-title-row");
  const heading = sourceText(source, [".players-archive-header"]) || "Counter-Strike Players";
  titleRow.append(createElement("h1", "md3p-title", heading));
  const playerTypeTabs = Array.from(new Map(
    Array.from(document.querySelectorAll('#navBarContainerFull a[href*="/players/archive/"]')).filter((item) => /^(Players|Retired Players)$/i.test(item.textContent.trim())).map((item) => [item.getAttribute("href") + "|" + item.textContent.trim(), item])
  ).values());
  const route = normalizeRoutePath(location.pathname);
  if (playerTypeTabs.length) {
    const tabs = createElement("nav", "md3p-type-tabs");
    tabs.setAttribute("aria-label", "Player directory type");
    playerTypeTabs.forEach((item) => {
      const link = dataAnchor(item.getAttribute("href"), "md3p-type-tab", item.textContent.trim());
      const target = new URL(link.href, location.href);
      const filter = new URLSearchParams(location.search).get("filter");
      if (filter) {
        target.searchParams.set("filter", filter);
        link.href = target.href;
      }
      if (normalizeRoutePath(target.pathname) === (route === "/players" ? "/players/archive/active" : route)) {
        link.classList.add("is-active");
        link.setAttribute("aria-current", "page");
      }
      tabs.append(link);
    });
    titleRow.append(tabs);
  }
  intro.append(titleRow);
  const alphabet = createElement("nav", "md3p-alphabet");
  alphabet.setAttribute("aria-label", "Filter players by first character");
  Array.from(source.querySelectorAll(".players-archive-navigation > a[href]")).forEach((item) => {
    const link = dataAnchor(item.getAttribute("href"), "md3p-letter", item.textContent.trim());
    if (item.classList.contains("active")) link.classList.add("is-active");
    if (item.classList.contains("active")) link.setAttribute("aria-current", "page");
    alphabet.append(link);
  });
  if (alphabet.childElementCount) intro.append(alphabet);
  main.append(intro);
  const cards = createElement("section", "md3p-player-grid");
  cards.setAttribute("aria-label", "Players");
  sourceRows.forEach((sourceRow) => {
    const href = sourceRow.getAttribute("href") || "";
    if (!href) return;
    const card = dataAnchor(href, "md3p-player-card");
    const image = sourceImage(sourceRow, ".players-archive-bodyshot", 200);
    if (image) appendDataImage(card, image, "md3p-player-photo", "");
    const copy = createElement("span", "md3p-player-copy");
    copy.append(createElement("strong", "md3p-player-nickname", sourceText(sourceRow, [".players-archive-nickname"]) || image?.alt || "Player"));
    copy.append(createElement("span", "md3p-player-name", sourceText(sourceRow, [".players-archive-name"])));
    const country = sourceText(sourceRow, [".players-archive-country"]);
    const flag = sourceImage(sourceRow, ".players-archive-country .flag, .players-archive-country img", 32);
    const countryLine = createElement("span", "md3p-player-country");
    if (flag) appendDataImage(countryLine, flag, "md3p-country-flag", "");
    if (country) countryLine.append(createElement("span", "", country));
    else setPlayerCountry(countryLine, flag);
    copy.append(countryLine);
    card.append(copy);
    cards.append(card);
  });
  if (!cards.childElementCount) cards.append(createElement("p", "", "No players found."));
  main.append(cards);
  const pagination = Array.from(source.querySelectorAll(".players-pagination a[href]"));
  if (pagination.length) {
    const index = Number(new URLSearchParams(location.search).get('page'));
    const page = Number.isSafeInteger(index) && index >= 0 ? index + 1 : 1;
    const previous = pagination.find(item => Number(new URL(item.href, location.href).searchParams.get("page")) < page - 1);
    const next = pagination.find(item => item !== previous);
    const makePager = label => playerPagination(label, "Page " + page, previous, next);
    titleRow.append(makePager("Player directory pages above results"));
    main.append(makePager("Player directory pages below results"));
  }
  layout.append(main);
  root.append(layout);
  grid.classList.add("md3-players-mounted");
  grid.append(root);
  installPlayerArchiveStyles();
}
export {
  rebuildPlayerArchive
};
