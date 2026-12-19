const DAY = 86400000;
const text = node => node?.textContent?.replace(/\s+/g, ' ').trim() || '';
function rowPeriod(row) {
  const link = row.querySelector('a[href*="/stats/"]');
  let params;
  try { params = new URL(link?.getAttribute('href') || '', document.baseURI).searchParams; } catch (_) {}
  const date = value => /^\d{4}-\d{2}-\d{2}$/.test(value || '') ? Date.parse(value + 'T00:00:00Z') : NaN;
  const timestamps = Array.from(row.cells?.[0]?.querySelectorAll('[data-unix]') || [], n => Number(n.dataset.unix)).filter(Number.isFinite);
  const start = date(params?.get('startDate')); const end = date(params?.get('endDate'));
  const label = text(row.cells?.[0]);
  return { start: Number.isFinite(start) ? start : timestamps[0], end: Number.isFinite(end) ? end + DAY : timestamps[1] ?? (/\bpresent\b/i.test(label) ? Math.floor(Date.now() / DAY) * DAY + DAY : undefined), label };
}
function rowStatus(row) {
  if (row.querySelector('.player-benched')) return 'benched';
  if (row.querySelector('.player-coach') || row.classList.contains('coach')) return 'coach';
  return /stand.?in/i.test(text(row.querySelector('.player-status')) + ' ' + row.className) ? 'stand-in' : 'active';
}
function playerTeamHistory(source) {
  const table = source?.querySelector('table.team-breakdown') || source?.querySelector('table:has(a[href*="/team/"])');
  const rows = [];
  let current;
  for (const row of Array.from(table?.rows || [])) {
    const link = row.querySelector('a[href*="/team/"]');
    if (link && !row.matches('.team-detail,[data-team-detail]')) {
      const period = rowPeriod(row); const image = link.querySelector('img');
      current = { name: text(link.querySelector('.team-name')) || image?.alt || text(link), href: link.getAttribute('href'), imageSource: link, ...period, segments: [], status: rowStatus(row), current: /\bpresent\b/i.test(period.label) };
      rows.push(current);
    } else if (current && row.matches('.team-detail,[data-team-detail]')) {
      current.segments.push({ ...rowPeriod(row), status: rowStatus(row) });
    }
  }
  if (!rows.length) {
    for (const node of source?.querySelectorAll('.timeline-team') || []) {
      const image = node.querySelector('img');
      if (image) rows.push({ name: image.alt || image.title || 'Team', imageSource: node, label: 'Period unavailable', segments: [] });
    }
  }
  for (const row of rows) {
    if (!row.segments.length && Number.isFinite(row.start) && Number.isFinite(row.end)) row.segments.push({ start: row.start, end: row.end, label: row.label, status: row.status });
  }
  const dates = rows.flatMap(row => row.segments.flatMap(p => [p.start, p.end])).filter(Number.isFinite);
  if (!dates.length) return { rows, ticks: [], start: 0, end: 1 };
  const firstYear = new Date(Math.min(...dates)).getUTCFullYear();
  const lastYear = new Date(Math.max(...dates) - 1).getUTCFullYear() + 1;
  const start = Date.UTC(firstYear, 0, 1); const end = Date.UTC(lastYear, 0, 1);
  const ticks = Array.from({ length: lastYear - firstYear + 1 }, (_, index) => ({ label: String(firstYear + index), position: (Date.UTC(firstYear + index, 0, 1) - start) / (end - start) * 100 }));
  return { rows: rows.slice().sort((a, b) => (a.start ?? Number.POSITIVE_INFINITY) - (b.start ?? Number.POSITIVE_INFINITY)), ticks, start, end };
}
export { playerTeamHistory };
