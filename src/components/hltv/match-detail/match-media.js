import {createTabPanel} from "../../navigation/tab-panel.js";
import { location } from "../../../core/navigation.js";
import { nodeText } from "../../foundation/text.js";
import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { createButton } from "../../actions/button.js";
import { isDark } from "../../../core/theme.js";
import { sourceText } from "../../../data/source.js";
import { dataAnchor } from "../../navigation/link.js";
import { createFilterSet } from "../../selection/chips.js";
import { createTabs } from "../../navigation/tabs.js";
import { PageResizeObserver, PageMutationObserver, pageListen } from "../../../core/resources.js";
function buildMatchMedia(source) {
  const replaySource = source.querySelector(".maps .streams");
  const liveLink = replaySource?.querySelector('a.hltv-live[href],a[href*="/live?matchId="]');
  const gotv = nodeText(replaySource?.querySelector(".gotv"));
  const watch = Boolean(liveLink || gotv || replaySource?.querySelector("[data-stream-provider], [data-stream-embed*='?channel='], [data-stream-embed*='player.kick.com']")) &&
    !/match over|finished/i.test(sourceText(source, [".teamsBox .countdown"]));
  const replays = [];
  const seen = /* @__PURE__ */ new Set();
  replaySource?.querySelectorAll("[data-stream-embed]").forEach((item) => {
    try {
      const url = new URL(item.dataset.streamEmbed, location.href);
      if (url.protocol !== "https:") return;
      let external, embed = "", provider;
      if (url.hostname === "player.twitch.tv" && url.searchParams.has("channel")) {
        const channel = url.searchParams.get("channel");
        if (!/^[\w-]+$/.test(channel)) return;
        external = new URL("https://www.twitch.tv/" + channel);
        url.searchParams.set("parent", location.hostname);
        url.searchParams.set("autoplay", "false");
        embed = url.href;
        provider = "Twitch";
      } else if (url.hostname === "player.kick.com" && /^\/[\w-]+\/?$/.test(url.pathname)) {
        external = new URL("https://kick.com" + url.pathname);
        url.searchParams.set("autoplay", "false");
        embed = url.href;
        provider = "Kick";
      } else if (url.hostname === "player.twitch.tv") {
        const video = url.searchParams.get("video")?.replace(/^v/, "");
        if (!/^\d+$/.test(video || "")) return;
        external = new URL("https://www.twitch.tv/videos/" + video);
        if (url.searchParams.get("t")) external.searchParams.set("t", url.searchParams.get("t"));
        url.searchParams.set("parent", location.hostname);
        url.searchParams.set("autoplay", "false");
        embed = url.href;
        provider = "Twitch";
      } else if (url.hostname === "kick.com" && /^\/[^/]+\/videos\/[\w-]+\/?$/.test(url.pathname)) {
        external = new URL(url.href);
        external.searchParams.set("autoplay", "false");
        provider = "Kick";
      } else if (["www.youtube.com", "youtube.com"].includes(url.hostname) && /^\/embed\/[\w-]+/.test(url.pathname)) {
        external = new URL("https://www.youtube.com/watch");
        external.searchParams.set("v", url.pathname.split("/")[2]);
        if (url.searchParams.get("start")) external.searchParams.set("t", url.searchParams.get("start"));
        url.searchParams.set("autoplay", "0");
        embed = url.href;
        provider = "YouTube";
      } else return;
      if (seen.has(external.href)) return;
      seen.add(external.href);
      replays.push({ flag: item.querySelector(".stream-flag"), label: nodeText(item) || "Match replay", external: external.href, embed, provider });
    } catch (_) {
    }
  });
  const nativeHighlights = Array.from(source.querySelectorAll("iframe.allstargg-iframe")).find((frame2) => {
    try {
      const url = new URL(frame2.dataset.md3OriginalSrc || frame2.getAttribute("src"));
      return url.origin === "https://allstar.gg" && url.pathname === "/iframe" && url.searchParams.has("playlist");
    } catch (_) {
      return false;
    }
  });
  const highlightSourceUrl = nativeHighlights?.dataset.md3OriginalSrc || nativeHighlights?.getAttribute("src");
  source.querySelectorAll("iframe.allstargg-iframe,.video-container iframe").forEach((frame2) => {
    if (!frame2.dataset.md3OriginalSrc) frame2.dataset.md3OriginalSrc = frame2.getAttribute("src") || "";
    frame2.src = "about:blank";
  });
  const demo = replaySource?.querySelector("[data-demo-link]")?.dataset.demoLink;
  if (!replays.length && !nativeHighlights && !demo && !liveLink && !gotv) return null;
  const section = createCard({ tag: "section", className: "md3md-card md3md-media", label: void 0 });
  section.id = "hltv-md3-match-media";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", watch ? "Watch" : "Rewatch"));
  if (demo?.startsWith("/download/demo/")) header.append(createButton({ variant: "text", label: "Download demo", className: "md3-result-action md3md-demo-link", onClick: null, href: demo }));
  if (liveLink) {
    const live = dataAnchor(liveLink.getAttribute("href"), "md3md-action", "HLTV Live");
    live.dataset.hltvMd3NativeNavigation = "true";
    header.append(live);
  }
  const replayPanel = createElement("div", "md3md-replay-panel");
  replayPanel.id = "hltv-md3-replay-panel";
  createTabPanel({element:replayPanel});
  const highlightPanel = createElement("div", "md3md-highlights-panel");
  highlightPanel.id = "hltv-md3-highlights-panel";
  createTabPanel({element:highlightPanel});
  const player = createElement("div", "md3md-replay-player");
  let selection = 0, activeMode = replays.length ? "replay" : "highlights";
  const frame = (url, title) => {
    const item = createElement("iframe", "md3md-media-frame");
    item.src = url;
    item.title = title;
    item.allow = "fullscreen; picture-in-picture";
    item.allowFullscreen = true;
    return item;
  };
  const launch = (target, label, onClick) => {
    const box = createElement("div", "md3md-media-launch");
    const button = createButton({ variant: "tonal", className: "", label });
    button.type = "button";
    button.addEventListener("click", onClick);
    box.append(button, createElement("span", "md3md-muted", "Playback starts only when you choose to play."));
    target.replaceChildren(box);
  };
  let activeChannel = null;
  const renderReplay = (play = false) => {
    const replay = replays[selection];
    if (!replay) return;
    if (watch && !play) {
      activeChannel?.setAttribute("aria-pressed", "false");
      activeChannel = null;
      player.replaceChildren();
      return;
    }
    const width = player.clientWidth || replayPanel.clientWidth;
    if (!replay.embed || width > 0 && width < 400) {
      const box = createElement("div", "md3md-media-launch md3md-replay-narrow");
      box.append(createElement("p", "", replay.label));
      const link = createButton({ variant: "text", label: "Watch on " + replay.provider + " ↗", className: "md3-result-action md3md-replay-external", onClick: null, href: replay.external });
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      box.append(link);
      player.replaceChildren(box);
    } else if (play) player.replaceChildren(frame(replay.embed, replay.label + (watch ? " — live stream" : " — match replay")));
    else launch(player, "Play match replay", () => renderReplay(true));
  };
  const renderHighlights = () => launch(highlightPanel, "Load Allstar Highlights", () => {
    const url = new URL(highlightSourceUrl);
    url.searchParams.set("theme", isDark() ? "night" : "day");
    url.searchParams.set("autoplay", "false");
    highlightPanel.replaceChildren(frame(url.href, "Allstar Highlights: " + sourceText(source, [".team1-gradient .teamName"]) + " vs. " + sourceText(source, [".team2-gradient .teamName"])));
  });
  const itemFlag = replay => {
    if (!replay.flag) return null;
    const image = createElement("img", "md3md-flag");
    image.src = replay.flag.src;
    image.alt = replay.flag.alt || "";
    return image;
  };
  const links = createElement("div", "md3md-vod-links");
  replays.forEach((replay, index) => {
    const link = dataAnchor(replay.external, "md3md-vod-row");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.append(createElement("span", "", replay.label), createElement("small", "", replay.provider + " ↗"));
    if (watch) {
      const row = createElement("div", "md3md-channel");
      const flag = itemFlag(replay);
      if (flag) link.prepend(flag);
      const play = createButton({variant:"text", label:"Watch", ariaLabel:"Watch " + replay.label + " on " + replay.provider, onClick: () => {
        if (activeChannel === play) return renderReplay();
        activeChannel?.setAttribute("aria-pressed", "false");
        activeChannel = play;
        play.setAttribute("aria-pressed", "true");
        selection = index;
        renderReplay(true);
        player.scrollIntoView({block:"center"});
      }});
      play.setAttribute("aria-pressed", "false");
      row.append(link,play);
      links.append(row);
    } else links.append(link);
  });
  if (replays.length) {
    if (watch) {
      links.classList.add("md3md-channel-list");
      replayPanel.append(player);
    } else if (replays.some((replay) => replay.embed)) {
      replayPanel.append(createFilterSet({ label: "Replay map", items: replays.map((replay, index) => ({ label: replay.label, value: String(index), selected: index === 0 })), onSelect: (value) => {
        selection = Number(value);
        renderReplay();
      } }), player);
      renderReplay();
    }
    replayPanel.append(links);
  }
  if (nativeHighlights) renderHighlights();
  const modes = [];
  if (replays.length) modes.push({ label: watch ? "Live streams (" + replays.length + ")" : "Match replays", value: "replay", panel: replayPanel.id, id: "hltv-md3-video-tab-replay" });
  if (nativeHighlights) modes.push({ label: "Allstar Highlights", value: "highlights", panel: highlightPanel.id, id: "hltv-md3-video-tab-highlights" });
  const activate = (mode) => {
    activeMode = mode;
    replayPanel.hidden = mode !== "replay";
    highlightPanel.hidden = mode !== "highlights";
    player.querySelector("iframe")?.remove();
    if (watch || replays.some((replay) => replay.embed)) renderReplay();
    if (nativeHighlights) renderHighlights();
  };
  if (!modes.length) {
    section.append(header);
    if (gotv) section.append(createElement("code", "md3md-gotv", gotv));
    return section;
  }
  const tabs = createTabs({ label: "Match video", items: modes, onSelect: activate });
  tabs.classList.add("md3md-media-modes");
  modes.forEach((mode, index) => document.getElementById(mode.panel)?.setAttribute("aria-labelledby", tabs.children[index].id));
  replayPanel.setAttribute("aria-labelledby", "hltv-md3-video-tab-replay");
  highlightPanel.setAttribute("aria-labelledby", "hltv-md3-video-tab-highlights");
  section.append(header);
  if (gotv) section.append(createElement("code", "md3md-gotv", gotv));
  section.append(tabs, replayPanel, highlightPanel);
  activate(activeMode);
  section.addEventListener("md3-section-toggle", (event) => {
    if (!event.detail.open) activate(activeMode);
  });
  const sizes = new PageResizeObserver(() => {
    if (player.querySelector("iframe") && player.clientWidth > 0 && player.clientWidth < 400) renderReplay(watch);
  });
  sizes.observe(player);
  const theme = new PageMutationObserver(() => {
    const playing = highlightPanel.querySelector("iframe");
    if (playing) {
      const url = new URL(playing.src);
      url.searchParams.set("theme", isDark() ? "night" : "day");
      if (playing.src !== url.href) playing.src = url.href;
    }
  });
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-hltv-md3-theme"] });
  pageListen(window, "pagehide", () => {
    sizes.disconnect();
    theme.disconnect();
  }, { once: true });
  return section;
}
export {
  buildMatchMedia
};
