function bettingPredictionPercent(source) {
  if (!source) return null;
  try {
    const style = JSON.parse(source.getAttribute("data-inline-style") || "{}");
    const match = String(style.width || "").match(/^\s*(\d+(?:\.\d+)?)%\s*$/);
    return match ? Math.max(0, Math.min(100, Number(match[1]))) : null;
  } catch (_) {
    return null;
  }
}
export {
  bettingPredictionPercent
};
