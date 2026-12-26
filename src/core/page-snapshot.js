import { pageState, createPageState } from "./page-state.js";
import { majorState } from "../components/hltv/major/state.js";
import { calendarState } from "../components/hltv/calendar/state.js";
import { genericState } from "../components/hltv/generic/state.js";
import { skinsState } from "../components/hltv/skins/state.js";
import { playerAwardsState } from "../components/hltv/player-awards/state.js";

// Keep the shared pageState identity. A cancelled navigation must restore the
// original objects, including the WeakMap and callbacks owned by the old page.
const timers = [
  [majorState, "majorRefreshTimer"],
  [calendarState, "calendarRefreshTimer"],
  [genericState, "genericPageRefreshTimer"],
  [skinsState, "skinsPageRefreshTimer"],
  [playerAwardsState, "awardsRefreshTimer"]
];

export function resetPageBuilderState() {
  Object.assign(pageState, createPageState());
  for (const [owner, key] of timers) owner[key] = 0;
}

export function capturePageBuilderState() {
  const snapshot = { ...pageState };
  for (const [owner, key] of timers) snapshot[key] = owner[key];
  return snapshot;
}

export function restorePageBuilderState(snapshot) {
  for (const key of Object.keys(pageState)) pageState[key] = snapshot[key];
  for (const [owner, key] of timers) owner[key] = snapshot[key];
}
