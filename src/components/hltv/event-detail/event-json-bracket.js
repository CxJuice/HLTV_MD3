import { eventSourceJson } from "./event-source-json.js";
import { createElement } from "../../foundation/element.js";
import { appendDataImage } from "../../media/image.js";
import { dataAnchor } from "../../navigation/link.js";
import { eventBracketTiers, visibleBracketSlots, bracketTeamId, bracketTeamName, collectBracketTeams } from './event-bracket-model.js';
function appendBracketLogo(target, team, className = 'md3ed-team-logo') {
  const logo = team?.teamLogo || team?.logo || team?.team?.logo;
  const src = logo?.dayLogoURL || logo?.url;
  if (!src) return false;
  appendDataImage(target, { src, lightSrc: logo.dayLogoURL, darkSrc: logo.nightLogoURL }, className, '');
  return true;
}
function buildEventJsonBracket(source) {
  const data = eventSourceJson(source, "data-slotted-bracket-json");
  const tiers = eventBracketTiers(data);
  if (!tiers.length) return null;
  const bracket = createElement("section", "md3ed-bracket-block md3ed-json-bracket");
  bracket.append(createElement("h3", "md3ed-bracket-title", data.name || "Playoffs"));
  const knownTeams = collectBracketTeams(tiers);
  const slotNames = /* @__PURE__ */ new Map();
  tiers.flatMap(tier => tier.rounds).forEach((round) => Object.entries(round)
    .filter(([key, slot]) => /^slot\d+$/.test(key) && slot)
    .sort(([a], [b]) => Number(a.slice(4)) - Number(b.slice(4)))
    .map(([, slot]) => slot).forEach((slot, index) => {
    if (slot?.slotId?.id) slotNames.set(slot.slotId.id, `${round.roundName?.shortName || round.roundName?.name || "Match"} ${index + 1}`);
  }));
  for (const tier of tiers) {
    const tierRoot = createElement('section', 'md3ed-bracket-tier');
    if (tier.name) tierRoot.append(createElement('h4', 'md3ed-tier-title', tier.name));
    const scroll = createElement('div', 'md3ed-chart-scroll');
    scroll.setAttribute('role', 'region'); scroll.tabIndex = 0;
    scroll.setAttribute('aria-label', [data.name || 'Playoffs', tier.name, 'bracket'].filter(Boolean).join(' '));
    const rounds = createElement('div', 'md3ed-rounds');
    rounds.style.setProperty('--md3ed-round-count', String(tier.rounds.length));
    tier.rounds.forEach((roundData, roundIndex) => {
    const round = createElement("section", "md3ed-round");
    const roundTitle = createElement('h4', 'md3ed-round-title', roundData.roundName?.name || 'Matches');
    const roundNumber = createElement('span', 'md3ed-round-index', String(roundIndex + 1).padStart(2, '0'));
    roundNumber.setAttribute('aria-hidden', 'true'); roundTitle.prepend(roundNumber); round.append(roundTitle);
    const matches = createElement("div", "md3ed-round-matches");
    visibleBracketSlots(roundData).forEach((slot) => {
      const matchup = slot.matchup || {};
      const match = createElement("div", "md3ed-match");
      if (slot.slotId?.id) match.dataset.slotId = slot.slotId.id;
      ["team1", "team2"].forEach((key, index) => {
        const dataTeam = matchup[key] || {};
        const team = createElement("div", "md3ed-match-team");
        const entry = slot[`slotEntry${index + 1}`];
        const teamName = bracketTeamName(dataTeam) || dataTeam.description || (entry?.slotId?.id ? `${entry.type === "LoserOf" ? "Loser" : "Winner"} · ${slotNames.get(entry.slotId.id) || entry.slotId.id}` : "TBD");
        if (!bracketTeamName(dataTeam)) team.classList.add('is-undecided');
        if (!appendBracketLogo(team, dataTeam)) team.append(createElement("span", "md3ed-team-placeholder", "?"));
        const name = createElement('span', 'md3ed-team-name', teamName); name.title = teamName; team.append(name);
        if (bracketTeamId(dataTeam)) team.dataset.teamId = bracketTeamId(dataTeam);
        const score = matchup.score?.[key] ?? matchup.score?.[`team${index + 1}Score`];
        if (typeof score === "number") team.append(createElement("strong", "md3ed-team-score", String(score)));
        if (typeof matchup.score?.team1Winner === 'boolean' && matchup.score.team1Winner === (index === 0)) team.classList.add('is-winner');
        if (dataTeam.candidates?.length) {
          const candidates = createElement('div', 'md3ed-team-candidates');
          candidates.setAttribute('aria-label', 'Possible teams');
          const seen = new Set();
          for (const candidate of dataTeam.candidates) {
            const id = bracketTeamId(candidate), known = knownTeams.get(id);
            if (id && seen.has(id)) continue;
            if (id) seen.add(id);
            const item = createElement('span', 'md3ed-team-candidate');
            if (id) item.dataset.teamId = id;
            appendBracketLogo(item, candidate.logo ? candidate : known, 'md3ed-candidate-logo');
            const label = bracketTeamName(candidate) || bracketTeamName(known) || (id ? `Team #${id}` : 'TBD');
            item.append(createElement('span', '', label)); candidates.append(item);
          }
          team.append(candidates);
        }
        match.append(team);
      });
      const matchData = matchup.match;
      if (String(matchData?.status).toLowerCase() === 'live') {
        match.classList.add('is-live');
        match.prepend(createElement('span', 'md3ed-live-label', 'LIVE'));
        const id = Number(matchData.matchId);
        const liveSource = Number.isSafeInteger(id) ? source.querySelector(`[data-livescore-match="${id}"]`) : null;
        liveSource?.querySelectorAll(':scope > .team').forEach((side, index) => {
          const current = side.querySelector('.current-map-score')?.textContent.trim();
          const maps = side.querySelector('.total-map-score')?.textContent.trim();
          if (!current) return;
          const score = createElement('strong', 'md3ed-team-score', current);
          if (maps) score.append(createElement('span', 'md3ed-team-series-score', ` (${maps})`));
          score.title = 'Current map score (maps won)';
          const team = match.querySelectorAll('.md3ed-match-team')[index];
          team?.querySelector('.md3ed-team-score')?.remove(); team?.append(score);
        });
      }
      if (matchData?.numberOfMaps) match.append(createElement("span", "md3ed-bracket-meta", `Bo${matchData.numberOfMaps}`));
      if (matchData?.matchPageURL) {
        const link = dataAnchor(matchData.matchPageURL, "md3ed-match-link");
        link.append(match);
        matches.append(link);
      } else matches.append(match);
    });
    if (matches.childElementCount) {
      round.append(matches);
      rounds.append(round);
    }
  });
    scroll.append(rounds); tierRoot.append(scroll); bracket.append(tierRoot);
  }
  return bracket;
}
export {
  buildEventJsonBracket
};
