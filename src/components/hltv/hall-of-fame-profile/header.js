import { createElement } from "../../foundation/element.js";
import { sourceText, sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { appendFact } from "./fact.js";
import { safeProfileHref } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { nodeText } from "../../foundation/text.js";

function appendFacts(heroCopy, source) {
  const facts = createElement("div", "md3hfp-facts");
  const info = source.querySelector(".playerInfoWrapper .playerInfo");
  info?.querySelectorAll(".playerInfoRow").forEach((row) => {
    const retirement = sourceText(row, [".retired-popup-row > :last-child"]);
    const right = retirement ? "Retired · " + retirement : sourceText(row, [".listRight"]);
    if (!right) return;
    if (row.classList.contains("playerAge")) {
      const split = right.match(/^(.*?)\s*Born\s*(.+)$/i);
      const age = (split?.[1] || right).trim();
      const born = (split?.[2] || "").trim();
      if (age) appendFact(facts, "Age", age);
      if (born) appendFact(facts, "Born", born);
      return;
    }
    const label = row.classList.contains("playerTeam") ? "Current team" : row.classList.contains("playerPrizeMoney") ? "Prize money" : sourceText(row, [".listLeft"]).replace(/\s*\([^)]*\).*$/, "").trim();
    if (label) appendFact(facts, label, right);
  });
  if (facts.childElementCount) heroCopy.append(facts);
}

function appendProfileTypes(heroCopy, typeLinks) {
  if (!typeLinks.length) return;
  const profileTypes = createElement("nav", "md3hfp-profile-types");
  profileTypes.setAttribute("aria-label", "Profile type");
  typeLinks.forEach((link) => {
    const href = safeProfileHref(link.getAttribute("href"));
    const label = link.textContent.replace(/Inductee\s*\d{4}/i, "").replace(/\s+/g, " ").trim();
    if (!href || !label) return;
    const typeLink = dataAnchor(href, "md3hfp-profile-type" + (link.classList.contains("selected") ? " is-active" : ""), label);
    if (link.classList.contains("selected")) typeLink.setAttribute("aria-current", "page");
    profileTypes.append(typeLink);
  });
  if (profileTypes.childElementCount) heroCopy.append(profileTypes);
}

export function createInducteeHeader(source) {
  const nameSource = source.querySelector(".playerNameWrapper .playerName");
  const nickname = sourceText(nameSource, [".playerNickname"]) || document.title.replace(/['’]s Counter-Strike Hof Profile.*$/i, "").trim();
  const realName = sourceText(nameSource, [".playerRealname"]);
  const typeLinks = Array.from(source.querySelectorAll(".person-types .person-type"));
  const currentType = typeLinks.find((link) => link.classList.contains("selected"));
  const typeText = nodeText(currentType);
  const inductedYear = typeText.match(/Inductee\s*(\d{4})/i)?.[1] || "";
  const portraitData = sourceImage(source, ".playerContainer .bodyshot-img", 300);
  const hero = createElement("header", "md3hfp-hero");
  const art = createElement("div", "md3hfp-portrait-wrap");
  if (portraitData) appendDataImage(art, portraitData, "md3hfp-portrait", portraitData.alt || nickname, "eager");
  else art.append(createElement("span", "md3hfp-avatar-fallback", nickname.slice(0, 2).toUpperCase()));
  const heroCopy = createElement("div", "md3hfp-hero-copy");
  const identity = createElement("div", "md3hfp-identity");
  const nameBlock = createElement("div", "md3hfp-name-block");
  nameBlock.append(createElement("p", "md3hfp-kicker", "HLTV · HALL OF FAME"));
  nameBlock.append(createElement("h1", "md3hfp-title", nickname));
  if (realName) nameBlock.append(createElement("p", "md3hfp-real-name", realName));
  identity.append(nameBlock);
  if (inductedYear) identity.append(createElement("span", "md3hfp-inducted-chip", `Inducted ${inductedYear}`));
  heroCopy.append(identity);
  appendFacts(heroCopy, source);
  appendProfileTypes(heroCopy, typeLinks);
  hero.append(art, heroCopy);
  return { hero, nickname };
}
