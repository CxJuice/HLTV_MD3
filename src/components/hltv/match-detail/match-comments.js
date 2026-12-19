import { buildDiscussion } from "../discussion/index.js";
function buildMatchComments(columns) {
  return buildDiscussion(columns.querySelector('.match-comments'), {
    id: 'hltv-md3-match-comments', className: 'md3md-comments'
  });
}
export { buildMatchComments };
