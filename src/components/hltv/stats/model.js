import { location } from "../../../core/navigation.js";
function safeStatsPageHref(rawHref) {
  try {
    const url = new URL(rawHref || "", location.href);
    return url.origin === location.origin && ["http:", "https:"].includes(url.protocol) ? url.href : "";
  } catch (_) {
    return "";
  }
}
export {
  safeStatsPageHref
};
