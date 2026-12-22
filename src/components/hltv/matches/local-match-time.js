const matchTimes = new Map();
let weekdayFormat;
export function localMatchTime(row) {
  const value = row.querySelector(".match-time[data-unix]")?.dataset.unix;
  if (!/^\d{10}(?:\d{3})?$/.test(value || "")) return null;
  const cached = matchTimes.get(value);
  if (cached) return cached;
  const date = new Date(Number(value) * (value.length === 10 ? 1000 : 1));
  const pad = n => String(n).padStart(2, "0");
  const day = [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join("-");
  weekdayFormat ??= new Intl.DateTimeFormat("en-US", {weekday:"long"});
  const result = {day, time: pad(date.getHours()) + ":" + pad(date.getMinutes()), weekday: weekdayFormat.format(date)};
  if (matchTimes.size >= 1024) matchTimes.clear();
  matchTimes.set(value,result);
  return result;
}
