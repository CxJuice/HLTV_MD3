import { buildDiscussion } from "../discussion/index.js";
const fanLogo = '.fan-con a[href^="/team/"] > img.teamLogo:only-child';
function showFanTeam(image) {
  if (image.alt && !image.parentElement.textContent.trim()) image.replaceWith(image.alt);
}
function buildMatchComments(columns) {
  const discussion = buildDiscussion(columns.querySelector('.match-comments'), {
    id: 'hltv-md3-match-comments', className: 'md3md-comments'
  });
  if (!discussion) return null;
  // Some fan logos fail before mounting, others load only when scrolled into view.
  discussion.addEventListener("error", event => {
    if (event.target.matches(fanLogo)) showFanTeam(event.target);
  }, true);
  for (const image of discussion.querySelectorAll(fanLogo)) {
    if (image.complete && !image.naturalWidth) showFanTeam(image);
  }
  return discussion;
}
export { buildMatchComments };
