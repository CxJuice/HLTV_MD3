import { chineseRegion } from "../../data/regions.js";

// Keep the country separate from the nickname used for sorting and comparisons.
export function setPlayerCountry(target, flag) {
  if (!target) return;
  const code = flag?.src?.match(/\/flags\/(?:\d+x\d+\/)?([a-z]{2})\./i)?.[1].toUpperCase();
  const name = flag?.title?.trim() || flag?.alt?.trim() || code;
  if (name) target.dataset.md3Country = name;
  else delete target.dataset.md3Country;
  const region = code || name;
  const zh = region && chineseRegion(region);
  if (zh && zh !== region) target.dataset.md3CountryZh = zh;
  else delete target.dataset.md3CountryZh;
}
