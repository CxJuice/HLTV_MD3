import { location } from '../../../core/navigation.js';

function hideDiscussionPlacements(source) {
  const placements = new Set();
  source.querySelectorAll('a[href*="/out2/"]').forEach(link => {
    if (link.closest('.post')) return;
    let url;
    try { url = new URL(link.getAttribute('href'), location.href); } catch (_) { return; }
    if (!/^https?:$/.test(url.protocol) || !/^\/out2\//.test(url.pathname)) return;
    if (url.origin !== location.origin && !['hltv.org', 'www.hltv.org'].includes(url.hostname)) return;
    let placement = link;
    while (placement.parentElement && placement.parentElement !== source && !placement.parentElement.matches('.forum') && !placement.parentElement.querySelector('.post,.thread-message,.thread-message-text,form,.md3-discussion-conversations')) placement = placement.parentElement;
    placements.add(placement);
  });
  source.querySelectorAll('.md3-discussion-placement').forEach(node => {
    if (!placements.has(node)) node.classList.remove('md3-discussion-placement');
  });
  placements.forEach(node => {
    if (!node.classList.contains('md3-discussion-placement')) node.classList.add('md3-discussion-placement');
  });
}
export { hideDiscussionPlacements };
