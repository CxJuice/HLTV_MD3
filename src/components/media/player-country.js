let regions;

// Keep the country separate from the nickname used for sorting and comparisons.
export function setPlayerCountry(target, flag) {
  if (!target) return;
  const code = flag?.src?.match(/\/flags\/(?:\d+x\d+\/)?([a-z]{2})\./i)?.[1].toUpperCase();
  const name = flag?.title?.trim() || flag?.alt?.trim() || code;
  if (name) target.dataset.md3Country = name;
  else delete target.dataset.md3Country;
  if (code) regions ??= new Intl.DisplayNames("zh-CN", { type: "region", fallback: "none" });
  const zh = code && regions.of(code);
  if (zh) target.dataset.md3CountryZh = zh;
  else delete target.dataset.md3CountryZh;
}
