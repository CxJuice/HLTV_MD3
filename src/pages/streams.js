import { createFilterChip } from "../components/selection/chips.js";
import { createStatus } from "../components/communication/status.js";
import { createNativeButton } from "../components/actions/native-button.js";
import { installRebuiltStreamsStyles } from "../components/hltv/streams/styles.js";
import { sourceImage, sourceText } from "../data/source.js";
import { location } from "../core/navigation.js";
import { createCard } from "../components/containment/card.js";
import { createElement } from "../components/foundation/element.js";
import { createPillAction } from "../components/actions/button.js";
import { pageListen } from "../core/resources.js";

import { appendDataImage } from "../components/media/image.js";
function rebuildStreamsSection() {
  const source = document.querySelector(".streams-section:not(#hltv-md3-streams-root)");
  if (!source || source.id === "hltv-md3-streams-root") return;
  installRebuiltStreamsStyles();
  const sourceRows = Array.from(source.querySelectorAll(".streams-list .streams-stream"));
  const sourceFilters = Array.from(source.querySelectorAll(".streams-filter"));
  const sourceTotal = Number.parseInt(sourceFilters[0]?.querySelector(".streams-filter-viewers")?.textContent?.replace(/[^\d]/g, "") || "", 10) || 0;
  if (sourceRows.length < sourceTotal) return;
  if (!sourceRows.length && !sourceFilters.length) return;
  const streamData = sourceRows.map((item, index) => {
    const categoryImage = sourceImage(item, ".streams-category", 24);
    const flagImage = sourceImage(item, ".streams-flag", 32);
    const viewers = Number.parseInt(item.getAttribute("data-frontpage-stream-viewers") || "", 10) || 0;
    const thumbnail = item.getAttribute("data-frontpage-stream-thumb") || "";
    const embed = item.getAttribute("data-frontpage-stream-embed-src") || "";
    let safeEmbed = "";
    try {
      const parsed = new URL(embed, location.href);
      if (parsed.protocol === "https:" && ["www.youtube.com", "youtube.com", "player.twitch.tv", "player.kick.com"].includes(parsed.hostname)) safeEmbed = parsed.href;
    } catch (_) {
    }
    return {
      id: String(index),
      title: item.getAttribute("data-frontpage-stream-title") || sourceText(item, [".streams-name"]) || "Live stream",
      viewers,
      type: item.getAttribute("data-frontpage-stream-type") || "",
      flagName: item.getAttribute("data-frontpage-stream-flag-name") || flagImage?.alt || "",
      flag: flagImage,
      category: categoryImage,
      categoryName: item.querySelector(".streams-category")?.getAttribute("title") || "",
      thumbnail: /^https:\/\//i.test(thumbnail) ? thumbnail : "",
      embed: safeEmbed,
      active: item.classList.contains("active")
    };
  }).filter((stream) => stream.title);
  const filters = sourceFilters.map((filter) => ({
    type: filter.getAttribute("data-frontpage-stream-filter-type") || "",
    label: filter.querySelector("span")?.textContent?.trim() || "All",
    count: filter.querySelector(".streams-filter-viewers")?.textContent?.trim() || ""
  }));
  const startStream = streamData.find((stream) => stream.active) || streamData[0];
  const root = createCard({ tag: "section", className: "md3n-module md3n-streams-module", label: void 0 });
  root.id = "hltv-md3-streams-root";
  root.setAttribute("aria-label", "Live Counter-Strike streams");
  const layout = createElement("div", "md3n-streams-layout");
  const player = createElement("section", "md3n-stream-player");
  player.setAttribute("aria-label", "Selected live stream");
  const playerHeader = createElement("header", "md3n-stream-player-header");
  playerHeader.append(createElement("h2", "md3n-stream-title", "Now playing"));
  player.append(playerHeader);
  const preview = createElement("div", "md3n-stream-preview");
  preview.setAttribute("aria-live", "polite");
  const directory = createElement("section", "md3n-stream-directory");
  const directoryHeader = createElement("header", "md3n-stream-directory-header");
  const directoryHeading = createElement("h2", "md3n-stream-title", "Top streams");
  const filterGroup = createElement("div", "md3n-stream-filters");
  filterGroup.setAttribute("role", "group");
  filterGroup.setAttribute("aria-label", "Filter streams by type");
  const cards = createElement("div", "md3n-stream-cards");
  const listFooter = createElement("footer", "md3n-stream-list-footer");
  const moreButton = createPillAction({ label: void 0, className: "md3n-stream-more", primary: false, compact: false });
  moreButton.type = "button";
  const listing = createElement("div", "md3n-stream-listing");
  const page = { type: "", expanded: false, selected: startStream?.id || "" };
  const formatViewers = (count) => count.toLocaleString();
  const buildCard = (stream) => {
    const button = createNativeButton({ className: "md3n-stream-card", label: void 0 });
    button.type = "button";
    button.dataset.streamId = stream.id;
    button.setAttribute("aria-pressed", String(stream.id === page.selected));
    if (stream.id === page.selected) button.classList.add("is-selected");
    if (stream.category) appendDataImage(button, stream.category, "md3n-stream-category", "");
    if (stream.flag) appendDataImage(button, stream.flag, "md3n-stream-flag", stream.flagName);
    const title = createElement("span", "md3n-stream-card-name", stream.title);
    title.title = stream.title;
    button.append(title, createElement("span", "md3n-stream-card-viewers", formatViewers(stream.viewers)));
    return button;
  };
  const renderPreview = () => {
    const stream = streamData.find((item) => item.id === page.selected) || startStream;
    if (!stream) {
      preview.replaceChildren(createStatus({tag:"p",className:"md3n-stream-empty",label:"No live streams are available right now.",kind:"status"}));
      return;
    }
    preview.replaceChildren();
    const launch = createNativeButton({ className: "md3n-stream-launch", label: void 0 });
    launch.type = "button";
    launch.disabled = !stream.embed;
    launch.setAttribute("aria-label", stream.embed ? `Play ${stream.title}` : `${stream.title} player is unavailable`);
    const image = stream.thumbnail ? appendDataImage(launch, { src: stream.thumbnail, alt: `${stream.title} stream preview` }, "md3n-stream-thumbnail") : null;
    if (image) image.addEventListener("error", () => image.remove(), { once: true });
    const play = createElement("span", "md3n-stream-play", stream.embed ? "▶" : "Unavailable");
    play.setAttribute("aria-hidden", "true");
    launch.append(play);
    launch.addEventListener("click", () => {
      if (!stream.embed) return;
      const frame = createElement("iframe", "md3n-stream-frame");
      frame.src = stream.embed;
      frame.title = `${stream.title} live stream`;
      frame.allow = "autoplay; encrypted-media; picture-in-picture";
      frame.allowFullscreen = true;
      frame.loading = "lazy";
      preview.replaceChildren(frame);
    }, { once: true });
    const details = createElement("div", "md3n-stream-now-meta");
    const nameLine = createElement("div", "md3n-stream-now-name");
    if (stream.flag) appendDataImage(nameLine, stream.flag, "md3n-stream-flag", stream.flagName);
    nameLine.append(createElement("strong", "", stream.title));
    if (stream.category) appendDataImage(nameLine, stream.category, "md3n-stream-category", stream.categoryName);
    const viewerLine = createElement("span", "md3n-stream-viewers", `${formatViewers(stream.viewers)} viewers`);
    details.append(nameLine, viewerLine);
    preview.append(launch, details);
  };
  pageListen(document, 'hltv-md3-stream-visibility', event => {
    if (!event.detail.player && preview.querySelector('iframe')) renderPreview();
  });
  const renderCards = () => {
    const matching = page.type ? streamData.filter((stream) => stream.type === page.type) : streamData;
    const visible = page.expanded ? matching : matching.slice(0, 12);
    cards.replaceChildren(...visible.map(buildCard));
    listFooter.hidden = matching.length <= 12;
    moreButton.textContent = page.expanded ? "Show fewer streams" : `Show all ${matching.length.toLocaleString()} streams`;
    moreButton.setAttribute("aria-expanded", String(page.expanded));
    listing.setAttribute("aria-label", `${matching.length} ${page.type ? page.type.toLowerCase() : ""} streams`);
    if (!visible.length) cards.append(createStatus({tag:"p",className:"md3n-stream-empty",label:"No streams in this category.",kind:"status"}));
  };
  filters.forEach((filter) => {
    const button = createFilterChip({ className: "md3n-stream-filter", label: filter.label + (filter.count ? " " + filter.count : ""), selected: filter.type === page.type });
    button.dataset.streamType = filter.type;
    button.setAttribute("aria-pressed", String(filter.type === page.type));
    button.addEventListener("click", () => {
      page.type = filter.type;
      page.expanded = false;
      filterGroup.querySelectorAll(".md3n-stream-filter").forEach((item) => {
        item.selected = item === button;
        item.setAttribute("aria-pressed", String(item === button));
      });
      renderCards();
    });
    filterGroup.append(button);
  });
  cards.addEventListener("click", (event) => {
    const button = event.target.closest(".md3n-stream-card");
    if (!button) return;
    page.selected = button.dataset.streamId;
    cards.querySelectorAll(".md3n-stream-card").forEach((item) => {
      const selected = item.dataset.streamId === page.selected;
      item.setAttribute("aria-pressed", String(selected));
      item.classList.toggle("is-selected", selected);
    });
    renderPreview();
  });
  moreButton.addEventListener("click", () => {
    page.expanded = !page.expanded;
    renderCards();
  });
  listFooter.append(moreButton);
  directoryHeader.append(directoryHeading, filterGroup);
  listing.append(cards, listFooter);
  directory.append(directoryHeader, listing);
  renderPreview();
  renderCards();
  player.append(preview);
  layout.append(player, directory);
  root.append(layout);
  source.replaceWith(root);
  const homeColumns = document.getElementById("hltv-md3-home-root")?.closest(".colCon.md3-home-mounted");
  if (homeColumns?.parentElement.matches(".widthControl")) homeColumns.after(root);
}
export {
  rebuildStreamsSection
};
