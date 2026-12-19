import { createElement } from '../../../foundation/element.js';

function decorateTeamAchievementsPanel({ sourcePanel, content }) {
  if (!sourcePanel?.closest('.teamProfile') || !/^(?:achievement|achievements)Box$/.test(sourcePanel.id)) return;
  content.querySelectorAll('.md3p-achievement-table tbody tr').forEach(row => {
    if (row.cells.length < 3) return;
    const placement = row.cells[0].textContent.trim();
    const chip = createElement('span', 'md3p-placement-chip', placement);
    if (/^1st$/.test(placement)) chip.classList.add('is-first');
    else if (/^(?:2nd|3rd|3-4th)$/.test(placement)) chip.classList.add('is-podium');
    row.cells[0].replaceChildren(chip);
    const event = row.cells[1].textContent.trim();
    row.cells[2].querySelector('a')?.setAttribute('aria-label', `Stats for ${event}`);
  });
}
export { decorateTeamAchievementsPanel };
