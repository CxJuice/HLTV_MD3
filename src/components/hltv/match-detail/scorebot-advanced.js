// Scorebot passes the same player to its Normal and Advanced Preact rows.
// Pair by the mounted <tr> so sorting, substitutions and side swaps are safe.
// Keep the version-specific Preact fields here. If they disappear the caller
// can still read the visible scoreboard columns.
export function scorebotAdvancedRows(teams, round) {
  const result = new Map();
  const rounds = Number(round);
  const board = teams[0]?.closest(".scoreboard");
  if (!board || !Number.isSafeInteger(rounds) || rounds < 1) return result;

  function visit(vnode, depth, swingOf) {
    if (!vnode || depth > 48) return;
    const element = vnode.__e;
    if (teams.includes(element) && typeof vnode.props?.swingOf === "function") {
      swingOf = vnode.props.swingOf;
    }
    // A Preact fragment points at the first <tr> too. Descend until we
    // reach the player component, before traversing any individual cells.
    if (vnode.type === "tr") return;
    if (element?.localName === "tr" && vnode.props?.player) {
      const player = vnode.props.player;
      const stats = player.advancedStats;
      if (!stats || player.nick !== element.querySelector(".nameCell")?.textContent) return;
      const kast = counter(stats.kast);
      const multi = counter(stats.multiKillRounds);
      if (kast == null && multi == null) return;
      // Only mirror the published text, independently of the five-stat estimate.
      let swing;
      try { swing = swingOf?.(player)?.text; } catch { /* Feed may still be warming up. */ }
      result.set(element, {
        kast: kast != null && kast <= rounds ? (kast === rounds ? "100" : (kast / rounds * 100).toFixed(1)) + "%" : undefined,
        multi: multi != null && multi <= rounds ? String(multi) : undefined,
        swing: typeof swing === "string" ? swing : undefined
      });
      return;
    }
    // Only descend DOM branches leading to these tables. Never traverse
    // the sibling minimap, game log or an unrelated scoreboard.
    if (typeof vnode.type === "string" && !teams.some(team =>
      element?.contains?.(team) || team.contains(element))) return;
    if (element === board && vnode.props?.match && Number(vnode.props.match.currentRound) !== rounds) return;
    if (Array.isArray(vnode.__k)) {
      for (const child of vnode.__k) visit(child, depth + 1, swingOf);
    }
  }
  const host = board.closest("#scoreboardElement");
  for (let node = board; node && host?.contains(node); node = node.parentElement) {
    if (!node.__k) continue;
    visit(node.__k, 0);
    if (result.size) break;
  }
  return result;
}

function counter(value) {
  if (typeof value === "string" && /^\d+$/.test(value)) value = Number(value);
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}
