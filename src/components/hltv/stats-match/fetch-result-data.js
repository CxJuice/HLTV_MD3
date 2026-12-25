import { requestPageText } from "../../../core/data-client.js";
import { location } from "../../../core/navigation.js";
import { isStatsMatchRoute } from "../../../core/routes.js";
import { resultDocumentCache } from "./state.js";
import { resultDataSource } from "./model.js";
async function fetchResultData(href) {
  const url = new URL(href, location.href);
  if (url.origin !== location.origin || !isStatsMatchRoute(url.pathname)) throw new Error("Invalid statistics destination");
  url.searchParams.delete("hltv-md3-view");
  url.hash = "";
  const key = url.href;
  if (resultDocumentCache.has(key)) return resultDocumentCache.get(key);
  const pending = (async () => {
    const html = await requestPageText(key, { ttl: 0, priority: "auto", timeout: 30000 });
    const doc = new DOMParser().parseFromString(html, "text/html");
    const native = doc.querySelector(".stats-match");
    if (!native) throw new Error("Statistics data is unavailable");
    const source = resultDataSource(native);
    source.dataset.md3DataUrl = key;
    return source;
  })().catch((error) => {
    if (resultDocumentCache.get(key) === pending) resultDocumentCache.delete(key);
    throw error;
  });
  resultDocumentCache.set(key, pending);
  if (resultDocumentCache.size > 8) resultDocumentCache.delete(resultDocumentCache.keys().next().value);
  return resultDocumentCache.get(key);
}
export {
  fetchResultData
};
