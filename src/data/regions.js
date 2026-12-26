const options = { type: "region", fallback: "none" };
const english = Intl.DisplayNames && new Intl.DisplayNames("en", options);
const chinese = Intl.DisplayNames && new Intl.DisplayNames("zh-CN", options);
const byName = new Map();
let indexed = false;

// Only these regions also occur as standalone UI labels outside country fields.
export const regionLabels = {};
for (const code of ["001", "150", "142", "019", "003", "005", "009", "002", "AU", "CN"]) {
  const name = english?.of(code);
  if (!name) continue;
  byName.set(name.toLowerCase(), code);
  regionLabels[name] = chinese.of(code) || name;
}

// Build the reverse lookup only when HLTV supplies a name without a code.
function indexCountries() {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  for (const first of alphabet) {
    for (const second of alphabet) {
      const code = first + second;
      const name = english.of(code)?.toLowerCase();
      if (!name) continue;
      // Prefer the current code when a deprecated one shares its name.
      if (byName.has(name) && new Intl.Locale("und-" + code).region !== code) continue;
      byName.set(name, code);
    }
  }
  indexed = true;
}

export function regionCode(name) {
  if (!english) return;
  const key = name.trim().toLowerCase();
  if (/^(?:[a-z]{2}|\d{3})$/.test(key)) {
    const code = key.toUpperCase();
    return english.of(code) ? code : undefined;
  }
  if (!indexed && !byName.has(key)) indexCountries();
  return byName.get(key);
}

export function chineseRegion(name) {
  const code = regionCode(name);
  return code ? chinese.of(code) ?? name : name;
}
