function formatNumber(value, kind = "number") {
  if (kind === "percent") return (value * 100).toFixed(2) + "%";
  if (kind === "swing") return (value > 0 ? "+" : "") + (value * 100).toFixed(2) + "%";
  if (kind === "money") return "$" + Math.round(value).toLocaleString("en-US");
  return Number(value).toFixed(2);
}
export {
  formatNumber
};
