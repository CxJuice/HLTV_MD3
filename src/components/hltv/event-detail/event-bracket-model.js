function visibleBracketSlots(round) {
  return Object.entries(round || {}).filter(([key, slot]) => /^slot\d+$/.test(key) && slot && !slot.hidden)
    .sort(([a], [b]) => Number(a.slice(4)) - Number(b.slice(4))).map(([, slot]) => slot);
}
function eventBracketTiers(data) {
  if (Array.isArray(data?.rounds)) return [{ name: data.tierName || '', rounds: data.rounds.filter(round => visibleBracketSlots(round).length) }].filter(tier => tier.rounds.length);
  const tiers = [];
  const order = key => {
    const tier = /^upper/i.test(key) ? 0 : /^lower/i.test(key) ? 1000 : 2000;
    if (/consolidation/i.test(key)) return tier;
    if (/grandFinal/i.test(key)) return tier + 1;
    if (/final/i.test(key)) return tier + 999;
    return tier + Number(key.match(/\d+/)?.[0] || 0) * 2 + (/dropdown/i.test(key) ? 1 : 0);
  };
  for (const [key, round] of Object.entries(data || {}).sort(([a], [b]) => order(a) - order(b))) {
    if (!round?.roundName || !visibleBracketSlots(round).length) continue;
    const category = /^upper/i.test(key) ? 'upper' : /^lower/i.test(key) ? 'lower' : 'finals';
    const name = category === 'upper' ? data.upperTierName || 'Upper Bracket' : category === 'lower' ? data.lowerTierName || 'Lower Bracket' : '';
    let tier = tiers.find(item => item.category === category);
    if (!tier) { tier = { category, name, rounds: [] }; tiers.push(tier); }
    tier.rounds.push(round);
  }
  return tiers;
}
function bracketTeamId(team) {
  const value = Number(team?.id?.teamId ?? team?.teamId ?? team?.team?.id?.teamId);
  return Number.isSafeInteger(value) && value > 0 ? String(value) : '';
}
function bracketTeamName(team) { return team?.teamName || team?.name || team?.team?.name || ''; }
function collectBracketTeams(tiers) {
  const teams = new Map();
  const visit = team => {
    const id = bracketTeamId(team);
    if (id && bracketTeamName(team)) teams.set(id, team);
    for (const candidate of team?.candidates || []) visit(candidate);
  };
  for (const tier of tiers) for (const round of tier.rounds) for (const slot of visibleBracketSlots(round)) {
    visit(slot.matchup?.team1); visit(slot.matchup?.team2);
  }
  return teams;
}
export { eventBracketTiers, visibleBracketSlots, bracketTeamId, bracketTeamName, collectBracketTeams };
