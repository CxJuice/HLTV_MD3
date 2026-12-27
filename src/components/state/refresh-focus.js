// Take the snapshot immediately before a synchronous DOM replacement, so
// responses that arrive after the user moved elsewhere cannot take focus.
export function rememberFocus(root) {
  const active = document.activeElement;
  if (!root?.contains(active)) return () => {};
  const key = active.dataset.focusKey || active.dataset.md3DisclosureKey;
  const href = active.getAttribute("href");
  const kind = active.localName;
  const group = active.classList[0];
  const peers = node => Array.from(node.querySelectorAll(kind))
    .filter(item => (!group || item.classList.contains(group)) && !item.disabled && !item.hidden);
  const index = peers(root).indexOf(active);
  return (next, fallback) => {
    if (!next?.isConnected || active.isConnected && active === document.activeElement) return;
    const items = peers(next);
    const match = items.find(item => key ? (item.dataset.focusKey || item.dataset.md3DisclosureKey) === key :
      href && item.getAttribute("href") === href);
    const target = match || (!key && !href && items[index]) || fallback || items[0];
    if (target) target.focus({ preventScroll: true });
  };
}
