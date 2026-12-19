import { createElement } from "../../foundation/element.js";
import { dataAnchor } from "../../navigation/link.js";
import { sourceImage } from "../../../data/source.js";
import { appendDataImage } from "../../media/image.js";
import { safeProfileHref } from "../profile/model.js";

// Article match tables have their own source contract, distinct from result
// summaries and player statistics. Parse rows atomically; unknown tables fall back.
function copyMatchDateTime(target, source) {
  const unix = Number(source?.getAttribute('data-unix'));
  if (!Number.isFinite(unix) || unix <= 0) return;
  const date = new Date(unix);
  if (Number.isFinite(date.getTime())) target.dateTime = date.toISOString();
}
function buildArticleMatchList(source) {
  const rows = Array.from(source.querySelectorAll('tbody > tr.team-row'));
  if (!rows.length || rows.some(row => row.querySelectorAll('.team-flex').length !== 2 || !row.querySelector('.score-cell,.time-cell') || !row.querySelector('.stats-button[href]'))) return null;
  const section = createElement('section', 'md3a-matches');
  section.setAttribute('aria-label', 'Article matches');
  for (const group of source.children) {
    const event = group.querySelector('.event-header-cell a[href]');
    if (event) section.append(dataAnchor(safeProfileHref(event.getAttribute('href')), 'md3a-match-event', event.textContent.trim()));
    for (const row of Array.from(group.children).filter(node => node.matches('tr.team-row'))) {
      const match = createElement('article', 'md3a-match-row');
      const dateSource = row.querySelector('.date-cell [data-unix]');
      const time = createElement('time', 'md3a-match-date', row.querySelector('.date-cell')?.textContent.trim());
      copyMatchDateTime(time, dateSource);
      match.append(time);
      const teams = Array.from(row.querySelectorAll('.team-flex'));
      const appendTeam = (team, index) => {
        const linkSource = team.querySelector('.team-name[href],a[href]');
        const image = sourceImage(team, 'img:not(.night-only)', 28);
        const name = team.querySelector('.team-name')?.textContent.trim() || image?.alt || team.textContent.trim() || 'TBD';
        const link = linkSource ? dataAnchor(safeProfileHref(linkSource.getAttribute('href')), 'md3a-match-team') : createElement('span', 'md3a-match-team');
        link.classList.add(index ? 'is-away' : 'is-home');
        if (image) appendDataImage(link, image, 'md3a-match-logo', '');
        link.append(createElement('span', 'md3a-match-name', name));
        match.append(link);
      };
      appendTeam(teams[0], 0);
      const score = createElement('div', 'md3a-match-score');
      const scoreSource = row.querySelector('.score-cell');
      if (scoreSource) {
        const status = row.querySelector('.score-cell-finished,.score-cell-status');
        if (status) score.append(createElement('span', 'md3a-match-status', status.textContent.trim()));
        const values = Array.from(scoreSource.querySelectorAll('.score'));
        const numbers = values.length ? values.map(node => node.textContent.trim()).join(' : ') : scoreSource.textContent.trim();
        score.append(createElement('strong', '', numbers));
      } else {
        const timeSource = row.querySelector('.time-cell');
        const clock = createElement('time', 'md3a-match-time', timeSource.textContent.trim());
        copyMatchDateTime(clock, timeSource.querySelector('[data-unix]'));
        score.append(clock);
      }
      match.append(score);
      appendTeam(teams[1], 1);
      const sourceLink = row.querySelector('.stats-button[href]');
      const link = dataAnchor(safeProfileHref(sourceLink.getAttribute('href')), 'md3a-match-open', sourceLink.textContent.trim() || 'Match');
      link.setAttribute('aria-label', `Match: ${teams.map(team => team.querySelector('.team-name')?.textContent.trim() || sourceImage(team)?.alt || 'TBD').join(' vs ')}`);
      match.append(link);
      section.append(match);
    }
  }
  return section;
}
export { buildArticleMatchList };
