const text = node => node?.textContent.replace(/\s+/g, ' ').trim() || '';

function isPendingMap(name) {
  return !name || /^(?:TBA|TBD|unknown|map|[-—?])$/i.test(name);
}

function collectMatchMaps(source) {
  const boxes = Array.from(source.querySelectorAll('.veto-box')).filter(node => !node.matches('.simulated-veto') && !node.closest('.simulated-veto-only'));
  const rows = box => Array.from(box.querySelectorAll('div')).filter(node => !node.children.length && /^\s*\d+\./.test(node.textContent));
  const vetoes = boxes.flatMap(rows).map(node => text(node).replace(/^\d+\.\s*/, ''));
  const format = boxes.filter(box => !rows(box).length).map(text).filter(Boolean).join(' ');
  const maps = Array.from(source.querySelectorAll('.mapholder')).filter(node => !node.matches('.simulated-map') && !node.closest('.simulated-veto-only,.simulated-veto-alt'));
  const confirmed = vetoes.length > 0 || maps.some(map => !isPendingMap(text(map.querySelector('.mapname'))));
  const toggle = source.querySelector('.simulated-veto-toggle-input');
  const nativeEnabled = toggle ? toggle.checked : true;
  const radios = Array.from(source.querySelectorAll('.simulated-veto-alt-input'));
  const nativeOption = Math.max(0, radios.findIndex(radio => radio.checked));
  // Exclude stream viewers and other unrelated widgets from update identity.
  const signature = JSON.stringify([boxes.map(box => box.outerHTML), source.querySelector('.simulated-veto')?.outerHTML, Array.from(source.querySelectorAll('.mapholder')).map(map => map.outerHTML), nativeEnabled, nativeOption]);
  return { format, vetoes, maps, confirmed, nativeEnabled, nativeOption, signature };
}

export { collectMatchMaps, isPendingMap };
