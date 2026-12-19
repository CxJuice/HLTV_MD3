import { createStatus } from "../components/communication/status.js";
import { createElement } from "../components/foundation/element.js";
import { sourceText } from "../data/source.js";
import { buildRankingNavigation } from "../components/hltv/ranking/navigation.js";
import { buildVrsInviteCard } from "../components/hltv/vrs-invites/vrs-invite-card.js";
import { installVrsInvitesStyles } from "../components/hltv/vrs-invites/styles.js";
function rebuildVrsInvitesPage() {
  const columns = document.querySelector(".colCon");
  const sourceColumn = columns?.querySelector(":scope > .contentCol") || document.querySelector(".contentCol");
  const source = sourceColumn?.querySelector(".ranking");
  const content = source?.querySelector(".ranking-vrs-event-invites");
  if (!columns || !source || !content || document.getElementById("hltv-md3-vrs-invites-root")) return;
  const root = createElement("main", "md3v-root");
  root.id = "hltv-md3-vrs-invites-root";
  root.setAttribute("aria-label", "Upcoming events with VRS invites");
  const hero = createElement("header", "md3v-hero");
  hero.append(createElement("p", "md3v-kicker", "Valve Regional Standings"), createElement("h1", "md3v-title", sourceText(content, [".regional-ranking-header"]) || "Upcoming Events with VRS invite"));
  const description = sourceText(content, [".ranking-description"]);
  if (description) hero.append(createElement("p", "md3v-description", description));
  const nav = buildRankingNavigation(source);
  if (nav) root.append(nav);
  const events = createElement("section", "md3v-events-section");
  const eventSources = Array.from(content.querySelectorAll(".ranking-vrs-events-wrapper > .ranking-vrs-event"));
  const eventHeader = createElement("header", "md3v-events-header");
  eventHeader.append(createElement("h2", "md3v-events-title", "Upcoming invites"));
  eventHeader.append(createElement("span", "md3v-event-total", String(eventSources.length) + (eventSources.length === 1 ? " event" : " events")));
  events.append(eventHeader);
  const grid = createElement("div", "md3v-event-grid");
  eventSources.forEach((sourceCard) => {
    const card = buildVrsInviteCard(sourceCard);
    if (card) grid.append(card);
  });
  if (!grid.childElementCount) grid.append(createStatus({tag:"p",className:"md3v-empty",label:"No upcoming VRS invites are listed.",kind:"status"}));
  events.append(grid);
  root.append(hero, events);
  columns.classList.add("md3v-mounted");
  columns.append(root);
  installVrsInvitesStyles();
}
export {
  rebuildVrsInvitesPage
};
