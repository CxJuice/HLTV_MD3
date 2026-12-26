import { accountProfile } from "../components/app/account.js";
import { supportsParsedPins } from "../components/hltv/matches/parsed-pins.js";
import { VM_SPA } from "./config.js";
import { nativeLocation } from "./navigation-state.js";
import { needsSiteRuntime } from "./navigation-routes.js";

function requiresDocumentLoad(body) {
  // A session change requires fresh site listeners, including login and logout.
  if (accountProfile(body) !== accountProfile(document)) return true;
  // Parsed articles have no HLTV listeners for selection and vote submission.
  if (body.querySelector(".news-vote[data-news-vote-id]")) return true;
  if (body.querySelector(".matches-v4 [data-match-pin-btn]") && (!VM_SPA || !supportsParsedPins(body))) return true;
  if (body.querySelector(".match-page #scoreboardElement, .match-page [data-live-demo-script], .match-page [data-scorebot-id], .matches-v4 .liveMatchesSection .match-wrapper, .matches-v4 .match-wrapper[live=true], .matches-v4 .expand-match-btn")) return true;
  const countdown = body.querySelector(".match-page [data-time-countdown]");
  if (!countdown) return false;
  // Only the native countdown with a known future start has a local renderer.
  return !countdown.matches(".teamsBox .countdown") || !(Number(countdown.dataset.unix) > Date.now()) ||
    /live|postponed|cancel|delay|over/i.test(countdown.textContent);
}

function formatTimestamps(parsed) {
  // Most timestamps only use numbers. Share named date formatters across this
  // navigation, without retaining a stale time zone across later navigations.
  const formatters = new Map();
  const named = (token, date) => {
    let formatter = formatters.get(token);
    if (!formatter) {
      const field = token[0] === "M" ? "month" : "weekday";
      formatter = new Intl.DateTimeFormat("en-US", { [field]: token.length === 4 ? "long" : "short" });
      formatters.set(token, formatter);
    }
    return formatter.format(date);
  };
  const two = (value) => String(value).padStart(2, "0");
  parsed.querySelectorAll("[data-unix][data-time-format]").forEach((node) => {
    // Search uses a single year token for the full local year.
    const format = node.getAttribute("data-time-format").replace(/^y-MM-dd$/, "yyyy-MM-dd");
    if (!/^(?:yyyy|yy|MMMM|MMM|MM|M|dd|d|EEEE|EEE|HH|H|mm|ss|[\s:.,/\-])+$/u.test(format)) return;
    const date = new Date(Number(node.getAttribute("data-unix")));
    if (!Number.isFinite(date.getTime())) return;
    const tokens = {
      yyyy: String(date.getFullYear()),
      yy: String(date.getFullYear()).slice(-2),
      MM: two(date.getMonth() + 1),
      M: String(date.getMonth() + 1),
      dd: two(date.getDate()),
      d: String(date.getDate()),
      HH: two(date.getHours()),
      H: String(date.getHours()),
      mm: two(date.getMinutes()),
      ss: two(date.getSeconds())
    };
    node.textContent = format.replace(/yyyy|EEEE|MMMM|MMM|EEE|yy|MM|dd|HH|mm|ss|M|d|H/g, (token) => tokens[token] ?? named(token, date));
  });
}

export function applyBodyAttributes(attributes) {
  Array.from(document.body.attributes).forEach((attribute) => document.body.removeAttribute(attribute.name));
  attributes.forEach(([name, value]) => document.body.setAttribute(name, value));
}

export function prepareNavigationSource(parsed, url, statsPanel = false) {
  if (!parsed.querySelector(".colCon, .contentCol, .widthControl")) throw new Error("The destination did not return an HLTV content page.");
  const title = parsed.title || "HLTV";
  // Keep inert heatmap coordinates for the stats renderer, never executable scripts.
  for (const data of parsed.querySelectorAll('.stats-match script.heatmap-data[type="application/json"]')) {
    const payload = parsed.createElement("div");
    payload.className = "heatmap-data";
    payload.hidden = true;
    payload.textContent = data.textContent;
    data.replaceWith(payload);
  }
  parsed.querySelectorAll('script, base, meta[http-equiv="refresh" i], object, embed').forEach((node) => node.remove());
  parsed.querySelectorAll("*").forEach((node) => {
    for (const name of node.getAttributeNames()) {
      if (/^on/i.test(name) || name === "srcdoc" || name === "autofocus") node.removeAttribute(name);
      else if (["href", "src", "action", "poster"].includes(name)) {
        const value = node.getAttribute(name);
        try {
          const target = new URL(value, url);
          if (/^javascript:/i.test(target.protocol)) node.removeAttribute(name);
          else if (value && !value.startsWith("#")) {
            // Builders use root-relative HLTV href selectors. Resolve relative
            // URLs against the destination before committing its history entry.
            const local = name === "href" && target.origin === nativeLocation.origin &&
              !target.username && !target.password && !target.pathname.startsWith("//");
            const resolved = local ? target.pathname + target.search + target.hash : target.href;
            if (value !== resolved) node.setAttribute(name, resolved);
          }
        } catch (_) {
          node.removeAttribute(name);
        }
      }
    }
  });
  // The native runtime formats its own timestamps. Do not rewrite a document
  // that will be discarded in favour of a live frame.
  if (requiresDocumentLoad(parsed.body) || (!statsPanel && needsSiteRuntime(url))) return null;
  // The builders copy image URLs into their own cards. Avoid fetching the
  // hidden source images as well, while respecting explicit loading priorities.
  for (const image of parsed.body.querySelectorAll('img:not([loading]):not([fetchpriority="high" i])')) {
    image.loading = "lazy";
  }
  const sourceStyles = Array.from(parsed.head.querySelectorAll('style,link[rel="stylesheet"]'));
  formatTimestamps(parsed);
  return { title, body: parsed.body, sourceStyles };
}
