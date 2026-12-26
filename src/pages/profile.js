import { installProfileStyles } from "../components/hltv/profile/styles.js";
import { normalizeRoutePath } from "../core/routes.js";
import { createElement } from "../components/foundation/element.js";
import { buildProfileTeamRoster } from "../components/hltv/profile/team-roster.js";
import { buildProfileSpotlight } from "../components/hltv/profile/spotlight.js";
import { location } from "../core/navigation.js";
import { pageFrame } from "../core/resources.js";
import { buildProfileHero } from "../components/hltv/profile/hero.js";
import { buildProfilePanels } from "../components/hltv/profile/panel-controller.js";

function rebuildProfilePage() {
  const team = document.querySelector(".teamProfile");
  const player = document.querySelector(".playerProfile");
  const source = team || player;
  const columns = source?.closest(".colCon");
  if (!source || !columns || columns.querySelector("#hltv-md3-profile-root")) return;
  installProfileStyles();
  const isTeam = Boolean(team);
  const isCoach = /^\/coach\/\d+(?:\/|$)/.test(normalizeRoutePath(location.pathname));
  const root = createElement("main", "md3p-root" + (isTeam ? " is-team" : isCoach ? " is-player is-coach" : " is-player"));
  root.id = "hltv-md3-profile-root";
  const hero = buildProfileHero(source, isTeam, isCoach);
  const { tabs, panel } = buildProfilePanels(root, source, { isTeam, isCoach, player });
  const roster = isTeam ? buildProfileTeamRoster(source) : null;
  const spotlight = buildProfileSpotlight(source);
  const trophyTimeline = spotlight.querySelector(".md3p-trophy-spotlight");
  root.append(hero);
  // Native profile order: identity, compact trophy strip, then section tabs.
  // Keep this outside the tab panel so switching sections preserves scroll.
  if (trophyTimeline) root.append(trophyTimeline);
  root.append(tabs);
  if (roster) root.append(roster);
  root.append(panel);
  if (spotlight.childElementCount) root.append(spotlight);
  columns.classList.add("md3p-mounted");
  if (isTeam) columns.classList.add("md3p-team-mounted");
  columns.append(root);
  if (location.hash === "#skins-loadout") pageFrame(() => root.querySelector("#hltv-md3-player-loadout")?.scrollIntoView());
}
export {
  rebuildProfilePage
};
