import { location } from "../../../core/navigation.js";
import { createElement } from "../../foundation/element.js";
import { sourceText } from "../../../data/source.js";
import { eventSourceJson } from "./event-source-json.js";
import { dataAnchor } from "../../navigation/link.js";

export function appendEventLinks(root, source) {
  const links = createElement("nav", "md3ed-event-links");
  links.setAttribute("aria-label", "Tournament links");
  const seen = new Set();
  function addLink(href, label, native = false) {
    if (!href || seen.has(href)) return;
    seen.add(href);
    const link = dataAnchor(href, "md3ed-event-destination", label);
    if (native) link.dataset.hltvMd3NativeNavigation = "true";
    links.append(link);
  }
  const coverageHub = source.querySelector('a.event-page-coverage-hub-container[href^="/major"]');
  if (coverageHub) addLink(coverageHub.getAttribute("href"), coverageHub.textContent.trim() || "Major coverage");
  for (const stage of source.querySelectorAll("a.linked-event[href]")) {
    addLink(stage.getAttribute("href"), sourceText(stage, [".linked-event-title", ".linked-event-name"]) || stage.textContent.trim());
  }
  const predictions = [
    [".toggle-bracket-predict", "md3-bracket-picks", "Pick’Em · Playoffs"],
    [".toggle-group-predict", "md3-group-picks", "Pick’Em · Groups"]
  ];
  for (const [selector, hash, label] of predictions) {
    if (!source.querySelector(selector)) continue;
    const url = new URL(location.href);
    url.searchParams.set("hltv-md3-source", "1");
    url.hash = hash;
    addLink(url.href, label, true);
  }
  for (const anchor of source.querySelectorAll("[data-slotted-bracket-prediction-json]")) {
    const href = eventSourceJson(anchor, "data-slotted-bracket-prediction-json")?.compareLink;
    if (typeof href === "string" && href.startsWith("/pickems/")) addLink(href, "Compare to friends", true);
  }
  for (const sticker of source.querySelectorAll("a.sticker-container[href]")) {
    addLink(sticker.getAttribute("href"), (sourceText(sticker, [".sticker-version"]) || "") + " stickers", true);
  }
  if (links.childElementCount) root.append(links);
}
