// HLTV's event coordinates use a 638px radar. The Nuke image is 1024x1031
// on a 1024x1050 stage. Its two floors are separated by a transparent band.
export const radarWidth = 638;
export function radarPanels(url, points) {
  const nuke = /\/de_nuke_lower_and_upper_radar_trans(?:_v\d+)?\.png(?:[?#]|$)/i.test(url || "");
  if (!nuke) return [{ key: "map", top: 0, height: 0, points }];
  const split = 327;
  return [
    { key: "lower", label: "Lower level", top: 0, height: split, points: points.filter(p => p.y < split) },
    { key: "upper", label: "Upper level", top: split, height: split, points: points.filter(p => p.y >= split) }
  ];
}
// Source-over compositing then puts one full-weight event near cyan/green,
// two overlapping events near yellow and dense clusters near red.
export function eventOpacity(weight, max) {
  return 1 - Math.pow(0.42, Math.max(0, weight) / (max > 0 ? max : 1));
}
export function densityStops(config) {
  const colors = config.gradient || config.heatmapData.gradient;
  const stops = Object.entries(colors || {}).map(([stop, color]) => [Number(stop), color])
    .filter(([stop]) => stop >= 0 && stop <= 1).sort(([a], [b]) => a - b);
  return stops.length ? stops : [[0, "blue"], [.5, "cyan"], [.6, "lime"], [.8, "yellow"], [1, "red"]];
}
