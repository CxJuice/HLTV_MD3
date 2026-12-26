// OpenRating's five-stat map regression. KAST uses percentage points, multi counts 2+ kill rounds.
// https://github.com/axel0806/openrating/blob/main/scoreboard/README.md
export function estimateLiveRating({ rounds, kills, deaths, multi, adr, kast }) {
  if (![rounds, kills, deaths, multi].every(Number.isSafeInteger) ||
      rounds < 1 || kills < 0 || deaths < 0 || deaths > rounds ||
      multi < 0 || multi > rounds || multi * 2 > kills ||
      ![adr, kast].every(Number.isFinite) ||
      adr < 0 || kast < 0 || kast > 100) return null;
  return 0.3146165 + (0.6174906 * kills - 0.6318487 * deaths + 0.3056574 * multi) / rounds
    + 0.0064540 * adr + 0.0036172 * kast;
}

function number(text, pattern) {
  const match = text?.trim().replaceAll("−", "-").replace(",", ".").match(pattern);
  return match ? Number(match[1]) : null;
}

export function readLiveRating(fields) {
  const count = /^(\d+)(?:\s*\(\d+\))?$/;
  const points = /^([+-]?\d+(?:\.\d+)?)\s*%?$/;
  return estimateLiveRating({
    rounds: number(fields.rounds, /^(?:R(?:ound)?\s*:?\s*)?(\d+)(?:\s*[-–]\s*.+)?$/i),
    kills: number(fields.kills, count),
    deaths: number(fields.deaths, count),
    multi: number(fields.multi, /^(\d+)$/),
    adr: number(fields.adr, /^(\d+(?:\.\d+)?)$/),
    kast: number(fields.kast, points)
  });
}

// HLTV only marks KAST and multi-kill columns in the header. Resolve the
// columns again after mode switches.
export function liveStatReader(table) {
  const header = table.rows[0];
  const index = name => header?.querySelector("." + name)?.cellIndex;
  const kast = index("pro-kast");
  const multi = index("pro-1plusKill");
  const advanced = kast != null && multi != null;
  const bar = table.closest(".scoreboard")?.querySelector(".topbarBg");
  // Warmup and the opening round can both report Round 1 before either side scores.
  const showRating = !/^\s*0\s*[:：]\s*0\s*$/.test(bar?.querySelector(".score")?.textContent);
  // Use the same denominator as the native KAST calculation, including OT.
  const rounds = (bar?.querySelector(".currentRoundText") || bar?.querySelector(".round"))?.textContent;
  const read = row => ({
    rounds,
    kills: row.querySelector(".killCell")?.textContent,
    deaths: row.querySelector(".deathCell")?.textContent,
    adr: row.querySelector(".adrCell")?.textContent,
    multi: row.cells[multi]?.textContent,
    kast: row.cells[kast]?.textContent
  });
  return { advanced, read, showRating };
}

export function formatLiveRating(fields) {
  const rating = readLiveRating(fields);
  return rating == null ? "—" : rating.toFixed(2);
}

export function liveRatingRows(table) {
  const { advanced, read, showRating } = liveStatReader(table);
  return advanced && showRating ? row => formatLiveRating(read(row)) : null;
}

export function setLiveRatingCell(row, value) {
  const heading = value === undefined;
  let cell = row.querySelector(".md3md-est-rating");
  if (!cell) {
    cell = document.createElement(heading ? "th" : "td");
    cell.className = "statCell md3md-est-rating";
    if (heading) {
      cell.scope = "col";
      cell.title = "Estimated map Rating 3.0 from KPR, DPR, ADR, KAST and MKPR (OpenRating)";
    }
  }
  const label = heading ? "≈RT" : value;
  if (cell.textContent !== label) cell.textContent = label;
  if (row.lastElementChild !== cell) row.append(cell);
}

export function syncLiveRatings(board) {
  for (const table of board.querySelectorAll(".scoreboard table.team")) {
    const rating = liveRatingRows(table);
    // An explicit mode avoids invalidating every stat cell on radar updates.
    table.toggleAttribute("data-md3-estimates", !!rating);
    for (const row of table.rows) {
      if (!rating || row.classList.contains("placeholder")) {
        row.querySelector(".md3md-est-rating")?.remove();
      } else if (row === table.rows[0]) {
        setLiveRatingCell(row);
      } else {
        setLiveRatingCell(row, rating(row));
      }
    }
  }
}
