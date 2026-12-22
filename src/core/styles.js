// The shared Greasy Fork styles and standalone sheets contain fixed pixel
// sizes. Adapt text declarations once on insertion, never on DOM mutations.
// Keep icon dimensions, line heights, custom properties and large scores.
export function adaptTextStyles(css) {
  return css.replace(/([;{]\s*font(?:-size)?\s*:\s*(?:[4-7]00\s+)?)(1\d|2[0-4])px\b|([;{]\s*font-weight\s*:\s*)(400|6[1-9]0|7[1-5]0)\b/g,
    (_, sizePrefix, size, weightPrefix, weight) => {
      if (size) return sizePrefix + 'var(--md3-size-' + size + ', ' + size + 'px)';
      return weightPrefix + (weight === '400' ? 'var(--md3-body-weight, 400)' : weight[0] + '00');
    });
}

function installUserscriptStyle(style) {
  if (!style) return null;
  const css = style.textContent || '';
  const adapted = adaptTextStyles(css);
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
