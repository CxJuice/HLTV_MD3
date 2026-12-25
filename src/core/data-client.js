const pages = new Map();
const reads = new Map();
const MAX_CHARS = 6 * 1024 * 1024;
let chars = 0;
const JSON_CACHE_PREFIX = "hltv-md3-data:";

function discard(key) {
  if (pages.has(key)) chars -= pages.get(key).response.html.length;
  pages.delete(key);
}

function cachePage(key, response, ttl, intent) {
  const { html } = response;
  if (!html || html.length > MAX_CHARS || !response.ok || response.url !== key ||
      response.headers.get("cf-mitigated") === "challenge" ||
      /_cf_chl_opt|challenge-stage|cf-challenge-running|challenge-form/i.test(html)) return;
  discard(key);
  while (pages.size >= 12 || chars + html.length > MAX_CHARS) discard(pages.keys().next().value);
  const now = Date.now();
  pages.set(key, { response, saved: now, expires: now + ttl, intent });
  chars += html.length;
}

async function load(url, kind, priority, signal, decode) {
  const response = await fetch(url, {
    credentials: "same-origin", priority, signal,
    headers: { Accept: kind === "json" ? "application/json" : "text/html" }
  });
  const { ok, status, headers } = response;
  const final = response.url || url;
  if (new URL(final).origin !== window.location.origin) throw new TypeError("Unexpected redirect");
  if (decode) return decode(response);
  if (kind === "json") {
    if (!ok) throw new Error("Query failed: " + status);
    return response.json();
  }
  const html = /text\/html/i.test(headers.get("content-type") || "") ? await response.text() : null;
  return { ok, status, headers, url: final, html };
}

// One transport per representation. Each caller owns its deadline and cancellation.
// Removing the record first also makes a late completion harmless after invalidation.
function settle(key, job, success, result) {
  if (reads.get(key) !== job) return;
  reads.delete(key);
  if (success && job.ttl) cachePage(job.url, result, job.ttl, job.intent);
  for (const finish of job.clients) finish(success, result);
}

async function read(input, { signal, timeout = 10000, priority = "low", ttl = 0, intent = false,
  navigation = false } = {}, kind = "html", decode) {
  if (signal?.aborted) throw signal.reason;
  const url = new URL(input, window.location.href);
  if (url.origin !== window.location.origin || !/^https?:$/.test(url.protocol) || url.username || url.password) {
    throw new TypeError("Page data requests must use the current origin");
  }
  url.hash = "";
  const key = url.href;
  const id = kind + ":" + key;
  const cached = kind === "html" && pages.get(key);
  if (cached) {
    const now = Date.now();
    if (cached.expires <= now) discard(key);
    // The logo and event adapters can already have the very same stats HTML.
    else if (navigation ? cached.intent || (now - cached.saved < 15000 && /^\/stats(?:\/players)?\/?$/.test(url.pathname))
                        : ttl && now - cached.saved < ttl) {
      if (navigation) discard(key);
      else {
        pages.delete(key);
        pages.set(key, cached);
      }
      return cached.response;
    } else if (navigation) discard(key);
  }
  let job = reads.get(id);
  if (!job) {
    job = { url: key, clients: new Set(), controller: new AbortController(), ttl: kind === "html" ? ttl : 0, intent };
    reads.set(id, job);
    load(key, kind, priority, job.controller.signal, decode).then(
      result => settle(id, job, true, result), error => settle(id, job, false, error));
  }
  if (navigation) job.ttl = 0;
  if (intent && job.ttl) {
    job.intent = true;
    job.ttl = ttl;
  }
  return new Promise((resolve, reject) => {
    function finish(success, value) {
      window.clearTimeout(timer);
      signal?.removeEventListener("abort", abort);
      job.clients.delete(finish);
      if (!job.clients.size && reads.get(id) === job) {
        reads.delete(id);
        job.controller.abort();
      }
      if (success) resolve(value);
      else reject(value);
    }
    const abort = () => finish(false, signal.reason);
    const timer = window.setTimeout(() => finish(false, new Error("Read timed out")), timeout);
    job.clients.add(finish);
    signal?.addEventListener("abort", abort, { once: true });
    if (signal?.aborted) abort();
  });
}

export function requestNavigation(input, signal) {
  return read(input, { navigation: true, priority: "auto", timeout: 30000, signal });
}

export function prefetchTab(input) {
  return read(input, { intent: true, ttl: 15000 });
}

export async function requestPageText(input, options) {
  const response = await read(input, { ttl: 30000, ...options });
  if (!response.ok || !response.html || response.headers.get("cf-mitigated") === "challenge") {
    throw new Error("Page data unavailable: " + response.status);
  }
  return response.html;
}

export function requestSuggestions(input, signal) {
  return read(input, { priority: "auto", signal }, "json");
}

// Profile readers stop at the header, without buffering the full match history.
export function requestProfileHeader(input, decode) {
  return read(input, { timeout: 6000 }, "profile", decode);
}

export function clearPageDataCache() {
  pages.clear();
  chars = 0;
  for (const [id, job] of reads) {
    reads.delete(id);
    job.controller.abort();
    for (const finish of job.clients) finish(false, job.controller.signal.reason);
  }
}

// Only public display data belongs here. Expire individual entries even when
// another team or event is updated in the same session.
export function sharedIndex(key, limit, age) {
  let entries;
  let dirty = false;
  function loadIndex() {
    if (entries) return entries;
    const saved = readSharedData(key, { maxAge: age });
    entries = new Map();
    if (Array.isArray(saved)) for (const item of saved.slice(-limit)) {
      if (Array.isArray(item) && item[1] > Date.now() && item[1] <= Date.now() + age) entries.set(item[0], item);
    }
    return entries;
  }
  return {
    get(id) {
      const record = loadIndex().get(id);
      return record?.[1] > Date.now() ? record[2] : null;
    },
    set(id, data) {
      loadIndex().delete(id);
      entries.set(id, [id, Date.now() + age, data]);
      if (entries.size > limit) entries.delete(entries.keys().next().value);
      dirty = true;
    },
    flush() {
      if (!dirty) return;
      dirty = false;
      const recent = [...entries.values()];
      while (recent.length && !writeSharedData(key, recent)) recent.splice(0, Math.ceil(recent.length / 4));
    }
  };
}

export function readSharedData(key, { maxAge = 86400000 } = {}) {
  try {
    const entry = JSON.parse(window.sessionStorage.getItem(JSON_CACHE_PREFIX + key));
    if (!Number.isFinite(entry?.savedAt) || Date.now() - entry.savedAt > maxAge) {
      window.sessionStorage.removeItem(JSON_CACHE_PREFIX + key);
      return null;
    }
    return entry.value;
  } catch { return null; }
}

export function writeSharedData(key, value) {
  try {
    const serialized = JSON.stringify({ savedAt: Date.now(), value });
    if (serialized.length > 180000) return false;
    window.sessionStorage.setItem(JSON_CACHE_PREFIX + key, serialized);
    return true;
  } catch { return false; }
}
