// Unseeded matches use both full round names and abbreviations in the sidebar.
export function matchRound(text, eventName) {
  const round = text.match(/(?:^|\s)((?:(?:Upper|Lower) Bracket |[UL]B )?(?:Opening Round|OR|Quarter-final|Semi-final|Final|Round (?:of )?\d+)|Group [A-H] (?:Decider(?: Match)?|Elimination Match|Winners' Match))(?: #\d+)?$/i);
  if (!round) return text;
  const prefix = text.slice(0, round.index).replace(/\s*[-–—]\s*$/, '');
  if (prefix && !eventName.toLowerCase().endsWith(prefix.toLowerCase())) return text;
  return round[0].trim()
    .replace(/^([UL])B OR\b/i, (_, side) => (side.toUpperCase() === "U" ? "Upper" : "Lower") + " Bracket Opening Round")
    .replace(/ Decider$/i, " Decider Match");
}
