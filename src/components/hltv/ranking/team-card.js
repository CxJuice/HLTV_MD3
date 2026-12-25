import { sourceText, sourceImage } from "../../../data/source.js";
import { isHiddenThemeVariant } from "../profile/model.js";
import { dataAnchor } from "../../navigation/link.js";
import { createElement } from "../../foundation/element.js";
import { setPortraitTeam } from "../../media/player-portrait.js";
import { appendPlayerPortrait } from "../../media/portrait-placeholder.js";
import { appendDataImage, appendPlayerFlag } from "../../media/image.js";
import { createActionLink } from "../../actions/button.js";
export function buildRankingLineup(players, source, logoSource, logo) {
  const list = createElement("div", "md3r-player-list");
  setPortraitTeam(list, source, logoSource);
  // The portrait background is always dark, independently of the page theme.
  const crest = logo && { src: logo.darkSrc || logo.src, alt: logo.alt };
  for (const { player, name } of players) {
    const link = dataAnchor(player.getAttribute("href"), "md3r-player-link");
    const art = createElement("span", "md3r-player-art md3-portrait-backdrop");
    appendPlayerPortrait(art, sourceImage(player, "img.playerPicture", 200), "md3r-player-photo");
    const badge = appendDataImage(art, crest, "md3r-player-team-logo md3-portrait-crest", "");
    const caption = createElement("span", "md3r-player-caption");
    const flag = sourceImage(player, "img.flag", 32);
    const nationality = appendPlayerFlag(caption, flag, "md3r-player-flag");
    for (const icon of [badge, nationality]) icon?.addEventListener("error", () => icon.remove(), { once: true });
    const nickname = createElement("strong", "", name);
    nickname.title = name;
    caption.append(nickname);
    link.append(art, caption);
    list.append(link);
  }
  return list;
}

function buildRankingTeamCard(source, targeted = false) {
  const teamLink = source.querySelector('.moreLink[href*="/team/"]');
  const detailLink = source.querySelector("a.details[href]");
  const teamName = sourceText(source, [".teamLine .name"]);
  if (!teamLink || !teamName) return null;
  const rank = sourceText(source, [".position"]);
  const logoSource = Array.from(source.querySelectorAll(".team-logo img")).find((image) => !isHiddenThemeVariant(image));
  const logo = sourceImage(logoSource || source, logoSource ? null : ".team-logo img", 76);
  const points = sourceText(source, [".teamLine .points"]);
  const region = sourceText(source, [".teamLine .region"]);
  const change = sourceText(source, [".change"]) || "-";
  const players = Array.from(source.querySelectorAll(".lineup-con .player-holder > a[href]"), player => ({
    player, name: sourceText(player, [".nick"]) || player.title
  })).filter(({ name }) => name);
  const card = createElement("article", "md3r-team-card");
  if (targeted) card.classList.add("is-target");
  const roster = createElement("details", "md3r-roster");
  const teamId = teamLink.pathname.match(/^\/team\/(\d+)/)?.[1];
  if (teamId) roster.dataset.md3RosterTeam = teamId;
  const identity = createElement("summary", "md3r-team-identity");
  identity.append(createElement("span", "md3r-rank", rank));
  if (logo) appendDataImage(identity, logo, "md3r-team-logo", "");
  const copy = createElement("span", "md3r-team-copy");
  const line = createElement("span", "md3r-team-line");
  line.append(createElement("strong", "md3r-team-name", teamName));
  if (points) {
    const metrics = createElement("span", "md3r-team-points", points);
    if (region) {
      const label = createElement("span", "md3-region-label");
      label.append(" · ", createElement("span", "", region));
      metrics.append(label);
    }
    line.append(metrics);
  } else if (region) {
    line.append(createElement("span", "md3r-team-points md3-region-label", region));
  }
  copy.append(line);
  const names = Array.from(source.querySelectorAll(".playersLine .rankingNicknames"), node => node.textContent.trim());
  const preview = (names.length ? names : players.map(({ name }) => name)).join(" · ");
  if (preview) copy.append(createElement("span", "md3r-preview", preview));
  const movement = createElement("span", "md3r-movement", change);
  movement.classList.add(/^\+\d/.test(change) ? "is-up" : /^-\d/.test(change) ? "is-down" : "is-steady");
  movement.setAttribute("aria-label", change === "-" ? "No ranking change" : "Ranking change " + change);
  identity.append(copy, movement);
  roster.append(identity);

  // Avoid fetching hundreds of portraits before their team is opened.
  const fillRoster = () => {
    if (!roster.open || roster.childElementCount > 1) return;
    if (players.length) {
      roster.append(buildRankingLineup(players, source, logoSource, logo));
    }
    const links = createElement("div", "md3r-team-links");
    links.append(createActionLink(teamLink.getAttribute("href"), "md3r-profile-link", teamLink.textContent.trim() || "HLTV Team profile", { compact: true }));
    if (detailLink) links.append(createActionLink(detailLink.getAttribute("href"), "md3r-details-link", detailLink.textContent.trim() || "Ranking details", { compact: true }));
    roster.append(links);
  };
  roster.addEventListener("toggle", fillRoster);
  if (targeted || source.querySelector(".teamLineExpanded")) {
    roster.open = true;
    fillRoster();
  }
  card.append(roster);
  return card;
}
export {
  buildRankingTeamCard
};
