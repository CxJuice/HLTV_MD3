import { createElement } from '../../../foundation/element.js';
function decorateRosterPanel({ isRosterPanel, content }) {
  if (!isRosterPanel) return;
  content.querySelectorAll('.md3p-roster-table-players').forEach(table => {
    const index = Array.from(table.tHead?.rows[0]?.cells || []).findIndex(cell => /^status$/i.test(cell.textContent.trim()));
    if (index < 0) return;
    table.querySelectorAll('tbody tr').forEach(row => {
      const cell = row.cells[index];
      if (!cell || cell.querySelector('.md3p-roster-status')) return;
      const value = cell.textContent.trim();
      if (!value) return;
      const badge = createElement('span', 'md3p-roster-status', value);
      if (/benched/i.test(value)) badge.classList.add('is-benched');
      cell.replaceChildren(badge);
    });
  });
  const nodes = Array.from(content.querySelectorAll(".md3p-data-node"));
  const monthPattern = /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/gi;
  const axis = nodes.map((node) => {
    const text = node.textContent.replace(/\s+/g, " ").trim().replace(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?=(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))/gi, "$1 ");
    const monthCount = (text.match(monthPattern) || []).length;
    return { node, text, monthCount };
  }).filter(({ node, text, monthCount }) => monthCount >= 8 && text.length <= 180 && !node.querySelector(".md3p-roster-timeline-component") && !/maps played|days in team|transfers from|parts ways with/i.test(text)).sort((a, b) => a.text.length - b.text.length)[0];
  if (axis?.node) {
    axis.node.classList.add("md3p-roster-timeline-axis");
    const axisTextWalker = document.createTreeWalker(axis.node, NodeFilter.SHOW_TEXT);
    let axisText = axisTextWalker.nextNode();
    while (axisText) {
      axisText.nodeValue = axisText.nodeValue.replace(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)(?=(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec))/gi, "$1 ").replace(/(['’]\d{2})(?=\d{4})/g, "$1 ");
      axisText = axisTextWalker.nextNode();
    }
  }
  const nav = nodes.map((node) => {
    const text = node.textContent.replace(/\s+/g, " ").trim();
    return {
      node,
      links: node.querySelectorAll('a[href*="/player/"]').length,
      monthCount: (text.match(monthPattern) || []).length,
      text
    };
  }).filter(({ node, links, monthCount, text }) => links >= 5 && links <= 12 && text.length <= 300 && !node.closest(".md3p-data-table") && !node.querySelector(".md3p-roster-timeline-component") && monthCount < 8 && !/maps played|days in team|transfers from|parts ways with/i.test(text)).sort((a, b) => a.text.length - b.text.length)[0];
  nav?.node.classList.add("md3p-roster-timeline-nav");
  const timelineControls = nodes.map((node) => ({
    node,
    links: node.querySelectorAll(".md3p-data-link").length,
    text: node.textContent.replace(/\s+/g, " ").trim()
  })).filter(({ text }) => text.length <= 120 && /\blast year\b/i.test(text) && /\ball time\b/i.test(text)).sort((a, b) => a.text.length - b.text.length)[0];
  timelineControls?.node.classList.add("md3p-roster-period-controls");
  const entryCandidates = nodes.map((node) => {
    const links = Array.from(node.querySelectorAll('a[href*="/player/"]'));
    const text = node.textContent.replace(/\s+/g, " ").trim();
    if (links.length !== 1 || !/maps played/i.test(text) || !/days in team/i.test(text)) return null;
    const href = links[0].getAttribute("href");
    return href ? { node, href } : null;
  }).filter(Boolean);
  const entries = entryCandidates.filter(({ node, href }) => !entryCandidates.some(
    (candidate) => candidate.href === href && candidate.node !== node && node.contains(candidate.node)
  ));
  entries.forEach(({ node }) => node.classList.add("md3p-roster-timeline-entry"));
  const transferCard = content.querySelector(".md3p-roster-transfers-card") || Array.from(content.querySelectorAll(".md3p-data-card")).find(
    (card) => /^transfers\b/i.test(card.querySelector(".md3p-data-heading")?.textContent.replace(/\s+/g, " ").trim() || "")
  );
  if (!transferCard) return;
  transferCard.classList.add("md3p-roster-transfers-card");
  Array.from(transferCard.querySelectorAll(".md3p-data-link")).forEach((link) => {
    if (link.textContent.replace(/\s+/g, " ").trim() === "Open link") link.classList.add("md3p-roster-transfer-action");
  });
  const transferCandidates = Array.from(transferCard.querySelectorAll("*")).filter((node) => !node.closest(".md3p-transfer-history")).map((node) => {
    const text = node.textContent.replace(/\s+/g, " ").trim();
    const eventCount = (text.match(/transfers from|is benched on|parts ways with/gi) || []).length;
    return eventCount === 1 && text.length <= 480 ? { node, text } : null;
  }).filter(Boolean);
  transferCandidates.filter(({ node }) => !transferCandidates.some((candidate) => candidate.node !== node && node.contains(candidate.node))).forEach(({ node }) => node.classList.add("md3p-roster-transfer-entry"));
}
export {
  decorateRosterPanel
};
