// The shared Greasy Fork styles and standalone sheets contain fixed pixel
// sizes. Adapt text declarations once on insertion, never on DOM mutations.
// Keep icon dimensions, line heights, custom properties and large scores.
export function adaptTextStyles(css) {
  return css.replace(/([;{]\s*font(?:-size)?\s*:\s*(?:[4-9]\d\d\s+)?)([89]|1\d|2[0-4])(?:\.\d+)?px\b/g,
    (_, prefix, size) => {
      const px = Math.max(11, Number(size));
      return prefix + 'var(--md3-size-' + px + ', ' + px + 'px)';
    }).replace(/([;{]\s*font(?:-weight)?\s*:\s*)([4-9]\d\d)\b/g,
      (_, prefix, value) => prefix + (value === '400' ? 'var(--md3-body-weight, 400)' : value < 650 ? '500' : '700'));
}

const radii = ['none', 'extra-small', 'small', 'medium', 'large', 'extra-large'];
export function adaptShapes(css) {
  // Keep circles, asymmetric corners, and pixel-precise icon geometry intact.
  return css.replace(/([;{]\s*border-radius\s*:\s*)([4-9]|1\d|2[0-8])px(?=\s*(?:!important\s*)?[;}])/gi,
    (_, prefix, px) => {
      const step = px <= 5 ? 1 : px <= 9 ? 2 : px <= 13 ? 3 : px <= 22 ? 4 : 5;
      return prefix + 'var(--md-sys-shape-corner-' + radii[step] + ', ' + [0,4,8,12,16,28][step] + 'px)';
    });
}

function installUserscriptStyle(style) {
  if (!style) return null;
  const css = style.textContent || '';
  const adapted = adaptShapes(adaptTextStyles(css));
  if (adapted !== css) style.textContent = adapted;
  const existing = style.id && document.getElementById(style.id);
  if (existing) {
    if (existing.textContent !== style.textContent) existing.textContent = style.textContent;
    return existing;
  }
  if (typeof GM_addStyle === "function") {
    try {
      const injected = GM_addStyle(style.textContent || "");
      if (injected && injected.nodeType === 1) {
        if (style.id) injected.id = style.id;
        return injected;
      }
    } catch (_) {
    }
  }
  (document.head || document.documentElement).append(style);
  return style;
}
export {
  installUserscriptStyle
};
