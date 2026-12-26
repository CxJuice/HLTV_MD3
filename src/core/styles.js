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

// Legacy styles only. New page sheets use the named tokens directly.
export function legacyShape(px) {
  if (px <= 3) return ['detail', 2];
  if (px <= 5) return ['extra-small', 4];
  if (px <= 9) return ['small', 8];
  if (px <= 13) return ['medium', 12];
  if (px <= 28) return ['large', 16];
  return ['full', 999];
}

export function adaptShapes(css) {
  return css.replace(/([;{]\s*border-radius\s*:\s*)([4-9]|1\d|2[0-8])px(?=\s*(?:!important\s*)?[;}])/gi,
    (_, prefix, px) => {
      const [role, fallback] = legacyShape(Number(px));
      return prefix + 'var(--md-sys-shape-corner-' + role + ', ' + fallback + 'px)';
    });
}

// Page styles survive SPA navigation. Join ordered fragments only on first use.
export function installPageStyles(id, ...sheets) {
  if (document.getElementById(id)) return;
  const style = document.createElement("style");
  style.id = id;
  style.textContent = sheets.length === 1 ? sheets[0] : sheets.join("\n");
  installUserscriptStyle(style);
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
