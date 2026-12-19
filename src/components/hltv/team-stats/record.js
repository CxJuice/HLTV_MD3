// A filtered view may have no games or unavailable fields. Never show a synthetic 0% in that case.
export function teamMapRecord(text) {
  const values = text.trim().match(/^(\d+)\s*\/\s*(\d+)\s*\/\s*(\d+)$/);
  if (!values) return null;
  const [wins, draws, losses] = values.slice(1).map(Number);
  const total = wins + draws + losses;
  if (!total || !Number.isSafeInteger(total)) return null;
  return { wins, draws, losses, winRate: (wins / total * 100).toFixed(1) + "%" };
}

// HLTV's filter counter can describe the pool before opponent/round filters.
export function mapScopeLabel(played, readout) {
  const total = readout.trim().match(/^([\d,]+)\s+maps?$/i);
  if (!total || !/^\d[\d,]*$/.test(played)) return readout;
  const count = Number(played.replaceAll(",", ""));
  const available = Number(total[1].replaceAll(",", ""));
  return count < available ? played + " of " + readout.trim() : readout;
}
