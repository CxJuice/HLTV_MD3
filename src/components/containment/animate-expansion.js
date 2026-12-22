import { canAnimate, cancelMotion, easing, playMotion, revealContent } from '../foundation/motion.js';

export function animateExpansion(body, open, immediate = false) {
  const settle = () => {
    body.hidden = !open;
    body.inert = false;
  };
  if (immediate || !canAnimate(body)) {
    cancelMotion(body);
    settle();
    return;
  }
  // Sample before interruption so reversing a partial expansion never jumps.
  const start = body.hidden ? 0 : body.getBoundingClientRect().height;
  const opacity = body.hidden ? 0 : getComputedStyle(body).opacity;
  cancelMotion(body);
  body.hidden = false;
  const end = open ? body.getBoundingClientRect().height : 0;
  if (start === end || Math.max(start, end) > window.innerHeight) {
    // Avoid relaying out an entire long table or discussion on every frame.
    settle();
    if (open && end) revealContent(body);
    return;
  }
  body.inert = !open;
  const frame = (height, opacity) => ({
    height: height + 'px', opacity, overflow: 'clip', minHeight: '0', boxSizing: 'border-box'
  });
  playMotion(body, [frame(start, opacity), frame(end, open ? 1 : 0)],
    open ? 250 : 200, easing.standard, settle);
}
