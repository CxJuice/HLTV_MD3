// HLTV also serves country flags under opaque /teamlogo/ URLs for national
// teams. Match the whole team name so clubs like "Team Liquid" are unaffected.
let countries;
export function isNationalTeam(name, flag) {
  if (!name) return false;
  const team = name.trim().replace(/^team\s+/i, "").replace(/\s+(?:fe|women|u\d{2})$/i, "").toLowerCase();
  if (flag?.alt && team === flag.alt.trim().toLowerCase()) return true;
  if (!countries) {
    countries = new Set(["usa", "uk", "england", "wales", "scotland", "northern ireland", "czech republic", "turkey"]);
    const regions = new window.Intl.DisplayNames("en", { type: "region", fallback: "none" });
    const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
    for (const first of alphabet) {
      for (const second of alphabet) {
        const region = regions.of(first + second);
        if (region) countries.add(region.toLowerCase());
      }
    }
  }
  return countries.has(team);
}
