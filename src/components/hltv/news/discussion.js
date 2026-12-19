import { buildDiscussion } from '../discussion/index.js';
function buildArticleDiscussion(source) {
  return buildDiscussion(source, { id: 'hltv-md3-article-discussion', titleId: 'hltv-md3-article-discussion-title', className: 'md3a-discussion' });
}
export { buildArticleDiscussion };
