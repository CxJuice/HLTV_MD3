import { createPageRoot } from "../layout/page-root.js";
import { sourceText } from "../data/source.js";
import { installConfirmedStyles } from "../components/hltv/confirmed/styles.js";
import { createElement } from "../components/foundation/element.js";
import { normalizeRoutePath } from "../core/routes.js";
import { location } from "../core/navigation.js";
import { createCard } from "../components/containment/card.js";
import { renderProfileEmbed } from "../components/hltv/profile/embed.js";
import { buildConfirmedEpisodes } from "../components/hltv/confirmed/episodes.js";
function rebuildConfirmedPage() {
  const columns = document.querySelector(".colCon");
  const source = columns?.querySelector(":scope > .contentCol .confirmed") || document.querySelector(".confirmed");
  if (!columns || !source || document.getElementById("hltv-md3-confirmed-root")) return;
  const current = source.querySelector(".current-show-container");
  const videoSource = current?.querySelector(".videoWrapper iframe");
  const heading = current?.querySelector(".title-container-text h1")?.cloneNode(true);
  heading?.querySelector(".live-indicator")?.remove();
  const title = heading?.textContent.trim() || sourceText(source, ["h1"]) || "HLTV Confirmed";
  const description = sourceText(current, [".title-container-text .description"]);
  const status = sourceText(current, [".live-indicator"]);
  installConfirmedStyles();
  const root = createPageRoot("confirmed", "md3c-root", "HLTV Confirmed episodes", normalizeRoutePath(location.pathname));
  const currentCard = createCard({ tag: "section", className: "md3c-card md3c-current", label: void 0 });
  currentCard.setAttribute("aria-label", "Current HLTV Confirmed episode");
  const video = createElement("div", "md3c-video");
  const renderedVideo = videoSource ? renderProfileEmbed(videoSource) : null;
  if (renderedVideo) video.append(renderedVideo);
  else video.append(createElement("span", "md3c-episode-placeholder", "Video unavailable"));
  const currentCopy = createElement("div", "md3c-current-copy");
  if (status) currentCopy.append(createElement("span", "md3c-status", status));
  currentCopy.append(createElement("h1", "md3c-title", title));
  if (description) currentCopy.append(createElement("p", "md3c-description", description));
  currentCard.append(video, currentCopy);
  const body = createElement("div", "md3c-body");
  const episodes = buildConfirmedEpisodes(source);
  if (episodes) body.append(episodes);
  const topicSource = source.querySelector(".agenda-box .newsdsl");
  if (topicSource?.textContent.trim()) {
    const agenda = createCard({ tag: "section", className: "md3c-card md3c-agenda", label: void 0 });
    const agendaHeader = createElement("header", "md3c-section-header");
    agendaHeader.append(createElement("h2", "md3c-section-title", sourceText(source, [".agenda-box .standard-headline"]) || "Episode topics"));
    agenda.append(agendaHeader, createElement("p", "md3c-agenda-copy", topicSource.textContent.trim()));
    body.append(agenda);
  }
  root.append(currentCard, body);
  columns.classList.add("md3-confirmed-mounted");
  columns.append(root);
}
export {
  rebuildConfirmedPage
};
