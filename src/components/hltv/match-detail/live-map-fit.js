// Use the untransformed layer. Its bounding rect includes HLTV's animated
// camera zoom, which must never feed back into the layout of the stage.
export function liveMapFit({width, height, mapWidth, mapHeight, screenHeight, phone}) {
  if (![width, height, mapWidth, mapHeight, screenHeight].every(n => Number.isFinite(n) && n > 0)) return null;
  const padding = phone ? 16 : 24;
  // Leave room for navigation, the score strip, map tools and player roster.
  const ceiling = Math.max(360, Math.min(640, screenHeight - 296));
  // A narrow desktop camera already scales the map down horizontally.
  // Reserve only the corresponding height, never less than HLTV's viewport.
  const widthScale = Math.min(1, (width - padding) / mapWidth);
  const target = phone ? Math.min(360, mapHeight + padding)
    : Math.min(ceiling, mapHeight * widthScale + padding);
  const area = Math.ceil(Math.max(height, target));
  const scale = Math.min(widthScale, (area - padding) / mapHeight);
  if (scale <= 0) return null;
  return {
    area,
    scale,
    // While following the action HLTV still pans around its original viewport.
    panX: (width - width * scale) / 2,
    panY: (area - height * scale) / 2
  };
}
