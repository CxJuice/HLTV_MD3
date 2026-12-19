import { createElement } from '../../foundation/element.js';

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
    const list = buildArticleEntityList(column, renderNode);
    if (list) body.append(list);
    else Array.from(column.childNodes).forEach(node => {
      const rendered = renderNode(node);
      if (rendered) body.append(rendered);
    });
    layout.append(body);
  }
  output.append(layout);
  return output;
}

// Only convert a complete, recognized flag + entity link list. Mixed prose,
// additional controls and unknown markup remain ordinary editorial content.
function buildArticleEntityList(source, renderNode) {
  const rows = [[]];
  for (const node of source.childNodes) {
    if (node instanceof Element && node.tagName === 'BR') rows.push([]);
    else if (node.nodeType !== Node.TEXT_NODE || node.textContent.trim()) rows.at(-1).push(node);
  }
  const entries = rows.filter(row => row.length);
  if (!entries.length || !entries.every(row => {
    const elements = row.filter(node => node instanceof Element);
    return elements.length === 2 && elements[0].matches('img.flag') &&
      elements[1].matches('a[href]') &&
      row[0] === elements[0] && row[1] === elements[1] &&
      /^\s*(?:\([^()]+\))?\s*$/.test(row.filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('')) &&
      /^(?:https?:\/\/[^/]+)?\/(?:team|player)\/\d+(?:\/|$)/.test(elements[1].getAttribute('href') || '') &&
      row.every(node => node.nodeType === Node.TEXT_NODE || elements.includes(node));
  })) return null;
  const list = createElement('ul', 'md3a-entity-list');
  for (const row of entries) {
    const item = createElement('li', 'md3a-entity-row');
    const [flag, link] = row.filter(node => node instanceof Element);
    const image = renderNode(flag);
    const identity = renderNode(link);
    identity.classList.add('md3a-entity-name');
    const detail = row.filter(node => node.nodeType === Node.TEXT_NODE).map(node => node.textContent).join('').trim();
    item.append(image, identity);
    if (detail) item.append(createElement('span', 'md3a-entity-detail', detail));
    list.append(item);
  }
  return list;
}

export { buildArticleColumns };
