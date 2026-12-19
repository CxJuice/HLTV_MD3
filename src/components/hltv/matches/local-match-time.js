const matchTimes = new Map();
export function localMatchTime(row) {
  const value = row.querySelector(".match-time[data-unix]")?.dataset.unix;
  if (!/^\d{10}(?:\d{3})?$/.test(value || "")) return null;
  const cached = matchTimes.get(value);
  if (cached) return cached;
  const date = new Date(Number(value) * (value.length === 10 ? 1000 : 1));
  const pad = n => String(n).padStart(2, "0");
  const day = [date.getFullYear(), pad(date.getMonth()+1), pad(date.getDate())].join("-");
  const result = {day, time: pad(date.getHours()) + ":" + pad(date.getMinutes()), weekday: date.toLocaleDateString("en-US", {weekday:"long"})};
  if (matchTimes.size >= 1024) matchTimes.clear();
  matchTimes.set(value,result);
  return result;
}
