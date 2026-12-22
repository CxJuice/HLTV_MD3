// The VM and Greasy Fork builds have separate userscript storage. Share UI
// preferences with each other and the extension on this HLTV origin. Keep
// the manager copy for upgrades, cleared site data and blocked site storage.
const pending = new Map();

function shareSetting(key, value) {
  try {
    localStorage.setItem(key, value);
    pending.delete(key);
  } catch {
    // A quota failure can leave an older value readable in localStorage.
    pending.set(key, value);
  }
}

function readSetting(key, fallback) {
  if (pending.has(key)) return pending.get(key);
  try {
    const shared = localStorage.getItem(key);
    if (shared !== null) return shared;
  } catch { /* Site storage may be disabled. */ }
  try {
    const saved = typeof GM_getValue === "function" ? GM_getValue(key, null) : null;
    // Do not persist defaults. A second installation may have real values.
    if (saved != null) {
      shareSetting(key, String(saved));
      return String(saved);
    }
  } catch { /* No userscript storage in the standalone extension. */ }
  return fallback;
}

function writeSetting(key, value) {
  shareSetting(key, value);
  try {
    if (typeof GM_setValue === "function") GM_setValue(key, value);
  } catch { /* The shared copy is still available. */ }
}
export {
  readSetting,
  writeSetting
};
