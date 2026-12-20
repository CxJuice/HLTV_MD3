import { createElement } from '../../foundation/element.js';
import { renderArticleBlocks } from './blocks.js';

// HLTV uses the same editorial columns in ordinary articles and live entries.
// Translate their structure explicitly rather than copying native layout CSS.
function buildArticleColumns(source, renderNode) {
  const grid = source.querySelector(':scope > .twocol-grid');
  if (!grid || Array.from(source.childNodes).some(node => node !== grid && node.textContent.trim())) return null;
  if (source.children.length !== 1 || Array.from(grid.childNodes).some(node => node.nodeType === Node.TEXT_NODE && node.textContent.trim())) return null;
  const columns = Array.from(grid.children);
  if (!columns.length || !columns.every(column => column.matches('.twocol-col'))) return null;
  const output = createElement('div', 'md3a-columns');
  const layout = createElement('div', 'md3a-columns-grid');
  for (const column of columns) {
    const body = createElement('div', 'md3a-column');
    body.append(...renderArticleBlocks(column.childNodes, renderNode));
    layout.append(body);
  }
  output.append(layout);
  return output;
}

export { buildArticleColumns };
