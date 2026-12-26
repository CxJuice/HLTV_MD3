import { setPortraitTeam } from "../../media/player-portrait.js";
import { rememberStatsColor } from "../stats/portraits.js";
import { appendPlayerPortrait } from "../../media/portrait-placeholder.js";
import { createElement } from "../../foundation/element.js";
import { sourceImage, sourceText } from "../../../data/source.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { buildProfileTeamSummary } from "./team-summary.js";
import { dataAnchor } from "../../navigation/link.js";
import { safeProfileHref } from "./model.js";
import { renderProfileDataNode } from "./data-node.js";
import { location } from "../../../core/navigation.js";

function appendSummary(heading, summary) {
  if (!summary) return;
  const summaryCard = createElement("div", "md3p-hero-summary");
  summaryCard.append(summary);
  heading.append(summaryCard);
}

function appendTeamIdentity(heading, source) {
  rememberStatsColor(location.href, source);
  const head = source.querySelector(".profileTopBox");
  const logo = sourceImage(head, ".profile-team-container .teamlogo:not(.night-only)", 128) || sourceImage(head, ".profile-team-container img", 128);
  const country = sourceImage(head, ".team-country .flag", 40);
  const name = sourceText(head, [".profile-team-name"]) || document.title.replace(/\s*[-|].*$/, "").trim();
  const identity = createElement("div", "md3p-identity");
  if (logo) appendDataImage(identity, logo, "md3p-team-logo", name);
  if (country) appendDataImage(identity, country, "md3p-country-flag", "");
  identity.append(createElement("h1", "md3p-title", name));
  const ranking = source?.querySelector(".profile-team-stats-container");
  const summary = ranking ? buildProfileTeamSummary(source) : null;
  heading.append(identity);
  appendSummary(heading, summary);
}

function appendPlayerIdentity(hero, heading, source, isCoach) {
  const portrait = sourceImage(source, ".player-summary-stat-box-left-bodyshot, .bodyshot-img", 520);
  const nickname = sourceText(source, [".playerInfoWrapper .playerNickname"]) || document.title.replace(/\s*[-|].*$/, "").trim();
  const realName = sourceText(source, [".playerInfoWrapper .playerRealname", ".playerInfoWrapper .playerRealName"]);
  const info = source.querySelector(".playerInfoWrapper .playerInfo");
  const teamLink = info?.querySelector('a[href^="/team/"]');
  const heroArt = createElement("div", "md3p-player-art md3-portrait-backdrop");
  const frame = source.querySelector(".playerContainer");
  rememberStatsColor(location.href, frame);
  rememberStatsColor(teamLink?.href, frame);
  setPortraitTeam(heroArt, frame, frame?.querySelector('img[src*="/teamlogo/"]') || teamLink?.querySelector("img"));
  appendPlayerPortrait(heroArt, portrait, "md3p-player-portrait", portrait?.alt || nickname);
  const identity = createElement("div", "md3p-identity");
  identity.append(createElement("p", "md3p-kicker", isCoach ? "Coach profile" : "Player profile"), createElement("h1", "md3p-title", nickname));
  const flag = sourceImage(source, ".player-summary-stat-box-left-flag img.flag, .playerInfoWrapper :is(.playerRealname,.playerRealName) img.flag", 32);
  if (realName || flag) {
    const details = createElement("p", "md3p-real-name", realName);
    appendPlayerFlag(details, flag, "md3p-player-flag");
    identity.append(details);
  }
  if (teamLink) identity.append(dataAnchor(safeProfileHref(teamLink.getAttribute("href")), "md3p-current-team", teamLink.textContent.replace(/\s+/g, " ").trim()));
  const summary = info ? renderProfileDataNode(info, { remaining: 240, images: 6 }) : null;
  heading.append(identity);
  const roles = createElement("nav", "md3p-profile-types");
  roles.setAttribute("aria-label", "Profile type and stats");
  for (const item of source.querySelectorAll(".person-types a.person-type[href],a.player-summary-stat-box-left-btn[href]")) {
    const href = safeProfileHref(item.getAttribute("href"));
    const label = item.textContent.replace(/Inductee\s*\d{4}/i, "").replace(/\s+/g, " ").trim();
    if (!href || !label || Array.from(roles.children).some(link => link.href === href)) continue;
    const link = dataAnchor(href, "md3p-current-team", label);
    if (item.classList.contains("selected")) link.setAttribute("aria-current", "page");
    roles.append(link);
  }
  if (roles.childElementCount) heading.append(roles);
  appendSummary(heading, summary);
  hero.append(heroArt);
}

export function buildProfileHero(source, isTeam, isCoach) {
  const hero = createElement("header", "md3p-hero");
  const heading = createElement("div", "md3p-hero-copy");
  if (isTeam) appendTeamIdentity(heading, source);
  else appendPlayerIdentity(hero, heading, source, isCoach);
  hero.append(heading);
  return hero;
}
