import { createElement } from '../../foundation/element.js';
import { appendDataImage } from '../../media/image.js';
import { sourceImage } from '../../../data/source.js';

// A team's Swiss record is cumulative. The circles are not a map score.
function buildStageTeam(spot, renderNode) {
  const name = spot.querySelector('.newsitem-stage-spot-name');
  const score = spot.querySelector('.newsitem-stage-spot-score');
  if (!name || !score) return null;
  const history = Array.from(spot.querySelectorAll('.stage-match[href]'));
  const team = createElement(history.length ? 'details' : 'div', 'md3a-stage-team');
  const row = createElement(history.length ? 'summary' : 'div', 'md3a-stage-row');
  const title = name.textContent.trim() || name.querySelector('img')?.alt || 'TBD';
  const status = spot.matches('.qualified') ? 'Qualified' : spot.matches('.eliminated') ? 'Eliminated' : '';
  if (status) {
    row.title = title + ' · ' + status;
    row.classList.add(spot.matches('.qualified') ? 'is-qualified' : 'is-eliminated');
  }
  const label = createElement('span', 'md3a-stage-label');
  appendDataImage(label, sourceImage(name, 'img', 22), 'md3a-ranking-badge', '');
  label.append(createElement('span', '', title));
  row.append(label, createElement('strong', '', score.textContent.trim()));
  team.append(row);
  for (const match of history) {
    const teams = match.querySelectorAll('.stage-history-team-logo');
    const opponent = teams[1]?.querySelector('img');
    if (teams.length !== 2 || !opponent?.alt) return null;
    const link = renderNode(match.cloneNode(false));
    link.classList.add('md3a-stage-match');
    const opponentLabel = createElement('span', 'md3a-stage-label');
    opponentLabel.append('vs ');
    appendDataImage(opponentLabel, sourceImage(teams[1], 'img', 20), 'md3a-ranking-badge', '');
    opponentLabel.append(createElement('span', '', opponent.alt));
    link.append(opponentLabel);
    const won = opponent.classList.contains('lost');
    const lost = teams[0].querySelector('img.lost');
    const wins = match.querySelectorAll('.circle.won').length;
    const losses = match.querySelectorAll('.circle.loss').length;
    const result = createElement('span', won ? 'md3a-rating-positive' : lost ? 'md3a-rating-negative' : '');
    result.textContent = [won ? 'W' : lost ? 'L' : '', wins + losses ? wins + '–' + losses : ''].filter(Boolean).join(' · ');
    result.title = 'Result · Record after match';
    link.append(result);
    team.append(link);
  }
  return team;
}

export function buildArticleStages(source, renderNode) {
  const overview = createElement('section', 'md3a-stages');
  const heading = source.querySelector('.newsitem-event-header');
  if (heading) overview.append(renderNode(heading.cloneNode(true)));
  const grid = createElement('div', 'md3a-stages-grid');
  for (const stage of source.querySelectorAll('.newsitem-stage')) {
    const header = stage.querySelector('.newsitem-stage-header');
    if (!header) return null;
    const card = createElement('section', 'md3a-stage');
    const heading = renderNode(header.cloneNode(true));
    heading.classList.add('md3a-stage-header');
    card.append(heading);
    for (const spot of stage.querySelectorAll('.newsitem-stage-spot')) {
      const team = buildStageTeam(spot, renderNode);
      if (!team) return null;
      card.append(team);
    }
    grid.append(card);
  }
  overview.append(grid);
  return grid.childElementCount && overview.querySelectorAll('a[href]').length === source.querySelectorAll('a[href]').length ? overview : null;
}
