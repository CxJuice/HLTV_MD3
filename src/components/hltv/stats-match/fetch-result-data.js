import { location } from "../../../core/navigation.js";
import { isStatsMatchRoute } from "../../../core/routes.js";
import { resultDocumentCache } from "./state.js";
import { resultDataSource } from "./model.js";
async function fetchResultData(href) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin || !isStatsMatchRoute(url.pathname)) throw new Error("Invalid statistics destination");
  url.searchParams.delete("hltv-md3-view");
  const key = url.href;
  if (!resultDocumentCache.has(key)) resultDocumentCache.set(key, (async () => {
    const response = await fetch(key, { credentials: "same-origin" });
    if (!response.ok) throw new Error("Statistics request failed: " + response.status);
    const doc = new DOMParser().parseFromString(await response.text(), "text/html");
    const native = doc.querySelector(".stats-match");
    if (!native) throw new Error("Statistics data is unavailable");
    const source = resultDataSource(native);
    source.dataset.md3DataUrl = key;
    return source;
  })().catch((error) => {
    resultDocumentCache.delete(key);
    throw error;
  }));
  return resultDocumentCache.get(key);
}
export {
  fetchResultData
};
