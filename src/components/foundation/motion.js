// Material Web easing curves. Only one application transition owns a surface.
export const easing = {
  standard: 'cubic-bezier(.2,0,0,1)',
  enter: 'cubic-bezier(0,0,0,1)',
  exit: 'cubic-bezier(.3,0,1,1)',
  emphasizedEnter: 'cubic-bezier(.05,.7,.1,1)'
};

const active = new Map();
let preference;

export function canAnimate(element) {
  if (!element?.isConnected || !element.animate) return false;
  if (!preference) {
    preference = matchMedia('(prefers-reduced-motion: reduce)');
    preference.addEventListener('change', () => {
      if (preference.matches) for (const animation of active.values()) animation.finish();
    });
  }
  return !preference.matches;
}

export function cancelMotion(element) {
  active.get(element)?.cancel();
  active.delete(element);
}

// Only call for explicit view changes. Live score updates keep their position.
export function revealContent(element) {
  playMotion(element, [{ opacity: 0.45 }, { opacity: 1 }], 150, easing.enter);
}

export function playMotion(element, frames, duration, curve, finish) {
  cancelMotion(element);
  if (!canAnimate(element)) {
    finish?.();
    return;
  }
  const animation = element.animate(frames, { duration, easing: curve });
  active.set(element, animation);
  animation.finished.then(() => {
    if (active.get(element) !== animation) return;
    active.delete(element);
    finish?.();
  }, () => {
    if (active.get(element) === animation) active.delete(element);
  });
}
