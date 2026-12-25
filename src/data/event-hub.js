import { sharedIndex } from "../core/data-client.js";

// Public metadata only. Never persist a live panel, session controls or HTML.
const hubs = sharedIndex("stats-events-v2", 8, 300000);
export const cachedEventHub = hubs.get;

export function rememberEventHub(hub) {
  if (hub.dataset.md3CachedHub) return;
  const overview = hub.querySelector('a.event-hub-top[href^="/events/"], .event-hub-bottom a[href^="/events/"]')?.getAttribute("href");
  const id = overview?.match(/^\/events\/(\d+)\/(?!matches(?:\?|$)|results(?:\?|$))[^/?#]+\/?$/)?.[1];
  const title = hub.querySelector(".event-hub-title")?.textContent.trim();
  if (!id || !title) return;
  const tabs = Array.from(hub.querySelectorAll(".event-hub-bottom a[href]"), a => [a.getAttribute("href"), a.textContent.trim()]);
  if (!tabs.length) return;
  hubs.set(id, {
    overview, title, tabs,
    status: hub.querySelector(".event-hub-indicator")?.textContent.trim(),
    banner: hub.querySelector(".event-hub-image")?.getAttribute("src")
  });
  hubs.flush();
}
