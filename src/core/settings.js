function readSetting(key, fallback) {
  try {
    if (typeof GM_getValue === "function") return GM_getValue(key, fallback);
  } catch (_) {
  }
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch (_) {
    return fallback;
  }
}
function writeSetting(key, value) {
  try {
    if (typeof GM_setValue === "function") {
      GM_setValue(key, value);
      return;
    }
  } catch (_) {
  }
  try {
    localStorage.setItem(key, value);
  } catch (_) {
  }
}
export {
  readSetting,
  writeSetting
};
