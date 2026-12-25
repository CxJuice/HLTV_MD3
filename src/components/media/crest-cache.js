import { sharedIndex } from "../../core/data-client.js";

// Store only the signed CDN paths, not DOM attributes or image bytes.
const logos = sharedIndex("team-crests-v2", 1152, 6 * 3600000);
const prefix = "https://img-cdn.hltv.org/teamlogo/";
const valid = value => typeof value === "string" && /^[\w.-]+(?:\?[^#]*)?$/.test(value);

export function cachedCrest(id) {
  const pair = id && logos.get(String(id));
  if (!Array.isArray(pair) || !valid(pair[0])) return null;
  const src = prefix + pair[0];
  return { src, lightSrc: src, darkSrc: valid(pair[1]) ? prefix + pair[1] : "" };
}

export function rememberCrest(id, logo) {
  if (!id || !/^[1-9]\d*$/.test(id)) return;
  const light = logo?.lightSrc || logo?.src;
  if (!light?.startsWith(prefix)) return;
  const a = light.slice(prefix.length);
  const b = logo.darkSrc?.startsWith(prefix) ? logo.darkSrc.slice(prefix.length) : "";
  if (!valid(a)) return;
  const old = logos.get(String(id));
  if (old?.[0] === a && (!b || b === old[1])) return;
  logos.set(String(id), b && b !== a && valid(b) ? [a, b] : [a]);
}

export const flushCrests = logos.flush;
