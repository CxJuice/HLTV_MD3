import { legacyShape } from '../src/core/styles.js';

function legacyCorner(px) {
  if (px === 0) return '0';
  const [role] = legacyShape(px);
  if (role === 'detail') return 'var(--md3-detail-corner)';
  if (role === 'large') return 'var(--md3-panel-corner)';
  return 'var(--md-sys-shape-corner-' + role + ')';
}

// The published CSS resource predates the M3 templates. Apply the same
// conversion during packaging and when reading that specific pinned version.
// Offsets for shared stylesheet fragments are measured AFTER this conversion.
export function upgradePinnedStyle(css) {
  return css
    .replace(/((?:border(?:-[\w-]+)?-radius|--md[\w-]+(?:-shape|-radius))\s*:\s*)((?:\d+px|0)(?:\s+(?:\d+px|0))*)(?=\s*(?:!important\s*)?[;}])/g,
      (_, prefix, value) => prefix + value.replace(/(\d+)px/g, (_, n) => legacyCorner(Number(n))))
    .replace(/(-card\s*\{[^{}]*?\bborder-radius:\s*)var\(--(?:md3-panel-corner|md-sys-shape-corner-medium)\)/g,
      '$1var(--md3-component-card-corner)')
    .replace(/\b(?:150|160)ms cubic-bezier\(\.2,0,0,1\)/g, 'var(--md3-state-motion)');
}
