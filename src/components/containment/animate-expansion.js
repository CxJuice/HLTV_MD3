const activeAnimations = new WeakMap();

export function animateExpansion(body, open, immediate = false, frame = null) {
  const previous = activeAnimations.get(body);
  if (!previous && !immediate && body.hidden === !open) return;
  const startHeight = body.hidden ? 0 : body.getBoundingClientRect().height;
  const startFrameHeight = frame?.getBoundingClientRect().height;
  if (previous) { previous.body.cancel(); previous.frame?.cancel(); previous.content?.forEach(item => item.cancel()); }
  activeAnimations.delete(body);
  body.style.removeProperty('overflow');
  body.style.removeProperty('min-height');
  body.style.removeProperty('box-sizing');
  if (immediate || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !body.isConnected) {
    body.hidden = !open;
    return;
  }
  body.hidden = false;
  const endHeight = open ? body.getBoundingClientRect().height : 0;
  body.style.overflow = 'hidden';
  body.style.minHeight = '0';
  body.style.boxSizing = 'border-box';
  const endFrameHeight = frame ? startFrameHeight + endHeight - startHeight : 0;
  const timing = { duration: open ? 200 : 160, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' };
  const frameAnimation = frame?.animate([
    { height: `${startFrameHeight}px`, overflow: 'hidden' },
    { height: `${endFrameHeight}px`, overflow: 'hidden' }
  ], timing);
  const animation = body.animate([
    { height: `${startHeight}px` },
    { height: `${endHeight}px` }
  ], timing);
  const contentAnimations = Array.from(body.children).filter(child => !child.hidden).map(child => child.animate(
    open
      ? [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'translateY(0)' }]
      : [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-4px)' }],
    { duration: open ? 140 : 100, easing: timing.easing, fill: 'both' }
  ));
  const running = { body: animation, frame: frameAnimation, content: contentAnimations };
  activeAnimations.set(body, running);
  animation.finished.then(() => {
    if (activeAnimations.get(body) !== running) return;
    activeAnimations.delete(body);
    body.style.removeProperty('overflow');
    body.style.removeProperty('min-height');
    body.style.removeProperty('box-sizing');
    body.hidden = !open;
    contentAnimations.forEach(item => item.cancel());
  }).catch(() => {});
}
