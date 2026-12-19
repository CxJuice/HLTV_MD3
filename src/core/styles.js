function installUserscriptStyle(style) {
  if (!style) return null;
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
