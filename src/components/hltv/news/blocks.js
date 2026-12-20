import { createElement } from '../../foundation/element.js';

const inlineTags = 'br, img.md3a-inline-image, a:not(.md3a-related-story), span, strong, b, em, i, u, s, small, sub, sup, code, kbd, samp, mark, del, ins, abbr';

// Work on rendered nodes so every link still goes through the normal URL and
// target checks. Only treat a whole line as a label if no prose is lost.
function parseLinkRow(nodes) {
  const flag = nodes[0].matches?.('img.flag') ? nodes[0] : null;
  const label = nodes[flag ? 1 : 0];
  if (!label?.textContent.trim()) return null;
  let link = label;
  while (link.matches?.('strong, b, em, i, span') && link.childElementCount === 1 &&
         link.textContent.trim() === link.firstElementChild.textContent.trim()) {
    link = link.firstElementChild;
  }
  if (!link.matches?.('a[href]:not(.md3a-related-story)') || link.querySelector('br, img, picture, iframe')) return null;
  const tail = nodes.slice(flag ? 2 : 1);
  if (tail.some(node => node.nodeType !== Node.TEXT_NODE)) return null;
  const detail = tail.map(node => node.textContent).join('').trim();
  if (detail && !/^(?:\([^()]+\)|\[[^\]]+\]|[*†‡]+)$/.test(detail)) return null;
  return { flag, label, link, detail };
}

export function buildArticleLinkList(nodes) {
  const lines = [[]];
  for (const node of nodes) {
    if (node.nodeName === 'BR') {
      if (lines.at(-1).length) lines.push([]);
    } else if (node.nodeType !== Node.TEXT_NODE || node.textContent.trim()) {
      lines.at(-1).push(node);
    }
  }
  if (!lines.at(-1).length) lines.pop();
  if (!lines.length) return null;
  const rows = lines.map(parseLinkRow);
  if (rows.includes(null) || (rows.length === 1 && !rows[0].flag)) return null;

  const list = createElement('ul', 'md3a-entity-list');
  for (const { flag, label, link, detail } of rows) {
    const item = createElement('li', 'md3a-entity-row');
    if (flag) item.append(flag);
    else item.style.gridTemplateColumns = 'minmax(0,1fr) auto';
    link.classList.add('md3a-entity-name');
    item.append(label);
    if (detail) item.append(createElement('span', 'md3a-entity-detail', detail));
    list.append(item);
  }
  return list;
}

// Article bodies, live updates and columns are grids. Keep an inline passage in
// one grid cell, including its whitespace and BRs, even for unrecognized formats.
export function renderArticleBlocks(nodes, renderNode) {
  const blocks = [];
  const inline = [];
  function flush() {
    if (!inline.length) return;
    const list = buildArticleLinkList(inline);
    if (list) blocks.push(list);
    else if (inline.length === 1) blocks.push(inline[0]);
    else {
      const flow = createElement('div', 'md3a-inline-flow');
      flow.append(...inline);
      blocks.push(flow);
    }
    inline.length = 0;
  }
  // Rendering can move the original images out of the live childNodes list.
  for (const node of Array.from(nodes)) {
    const rendered = renderNode(node);
    if (!rendered) continue;
    // Event tables can be followed by an empty spacer. The grid owns spacing.
    if (rendered.matches?.('div:empty') && !rendered.attributes.length) continue;
    if (rendered.nodeType === Node.TEXT_NODE) {
      if (inline.length || rendered.textContent.trim()) inline.push(rendered);
    } else if (rendered.matches(inlineTags) && !rendered.querySelector('picture, img:not(.md3a-inline-image), iframe')) {
      inline.push(rendered);
    } else {
      flush();
      blocks.push(rendered);
    }
  }
  flush();
  return blocks;
}
