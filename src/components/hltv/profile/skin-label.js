// HLTV's loadout cards only print the finish. The item route identifies the
// weapon, and distinguishes variants that share a title (e.g. Doppler).
const weapons = new Map(Object.entries({
  "ak-47": "AK-47", "m4a1-s": "M4A1-S", m4a4: "M4A4", awp: "AWP", aug: "AUG",
  "ssg-08": "SSG 08", "sg-553": "SG 553", "galil-ar": "Galil AR", famas: "FAMAS",
  "scar-20": "SCAR-20", g3sg1: "G3SG1", "usp-s": "USP-S", "five-seven": "Five-SeveN",
  "cz75-auto": "CZ75-Auto", "glock-18": "Glock-18", "tec-9": "Tec-9", "r8-revolver": "R8 Revolver",
  "mac-10": "MAC-10", "mp5-sd": "MP5-SD", "ump-45": "UMP-45", "pp-bizon": "PP-Bizon",
  "mag-7": "MAG-7", "sawed-off": "Sawed-Off", xm1014: "XM1014", "m9-bayonet": "M9 Bayonet"
}));
const variants = new Map(Object.entries({
  s: "Sapphire", r: "Ruby", bp: "Black Pearl", e: "Emerald",
  p1: "Phase 1", p2: "Phase 2", p3: "Phase 3", p4: "Phase 4",
  "phase-one": "Phase 1", "phase-two": "Phase 2", "phase-three": "Phase 3", "phase-four": "Phase 4"
}));
const titleCase = slug => slug.replace(/-/g, " ").replace(/\b[a-z]/g, c => c.toUpperCase());

export function skinLabel(path, title = "", phase = "") {
  const [, model = "", slug = ""] = path.match(/^\/skins\/[^/]+\/([^/]+)\/([^/]+)\/?$/) || [];
  const weapon = weapons.get(model) || (/^mp\d+$/.test(model) ? model.toUpperCase() : titleCase(model));
  const suffix = slug.match(/^(?:gamma-)?doppler-(sapphire|ruby|black-pearl|emerald|phase-\w+)$/)?.[1];
  const variant = suffix ? (variants.get(suffix) || titleCase(suffix)) : variants.get(phase.toLowerCase()) || phase;
  const finish = title || titleCase(suffix ? slug.slice(0, -suffix.length - 1) : slug);
  const showVariant = variant && !finish.toLowerCase().includes(variant.toLowerCase());
  return { weapon, finish: showVariant ? [finish, variant].filter(Boolean).join(" · ") : finish };
}
