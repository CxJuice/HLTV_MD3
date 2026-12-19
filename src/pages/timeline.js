import { sourceImage, sourceText } from "../data/source.js";
import { installTimelineStyles } from "../components/hltv/timeline/styles.js";
import { createElement } from "../components/foundation/element.js";
import { appendDataImage } from "../components/media/image.js";
import { createPillAction } from "../components/actions/button.js";
import { createStatus } from "../components/communication/status.js";
function rebuildTimelinePage() {
  const columns = document.querySelector(".colCon");
  const content = columns?.querySelector(":scope > .contentCol");
  const game = content?.querySelector(".timeline-game");
  const host = content?.querySelector("[data-timelinegame]");
  if (!game && host?.querySelector(":scope > h2")?.textContent.trim() === "Unexpected Application Error!") {
    // The site's daily game failed before a board was mounted. Do not render the stack trace.
    const root = createElement("main", "md3tl-root");
    root.id = "hltv-md3-timeline-root";
    const shell = createElement("div", "md3tl-shell");
    const retry = createPillAction({ label: "Try again", primary: true });
    retry.addEventListener("click", () => window.location.reload());
    shell.append(createElement("h1", "md3tl-title", "Counter-Strike timeline"),
      createStatus({ label: "HLTV could not load today's game.", kind: "error" }), retry);
    root.append(shell);
    host.append(root);
    columns.classList.add("md3timeline-mounted");
    installTimelineStyles();
    return;
  }
  if (!columns || !content || !game) return;
  const sourceHeader = game.querySelector(".timeline-header");
  const sourceList = game.querySelector(".timeline-container");
  const sourceCheck = game.querySelector("#check-btn");
  const sourceSignIn = game.querySelector(".sign-in-cta");
  if (!sourceHeader || !sourceList || !sourceCheck) return;
  const logo = sourceImage(sourceHeader, ".timeline-logo", 156);
  const description = sourceText(sourceHeader, [".game-description"]) || "Arrange the cards in chronological order, oldest first";
  const cardData = Array.from(sourceList.querySelectorAll(".timeline-game-card")).map((card) => ({
    element: card,
    image: sourceImage(card, ".picture img", 260),
    title: sourceText(card, [".text"]) || card.textContent.replace(/\s+/g, " ").trim()
  }));
  const guidelineLabels = Array.from(game.querySelectorAll(".timeline-guideline-text")).map((node) => node.textContent.replace(/\s+/g, " ").trim());
  const describedBy = game.querySelector("#DndDescribedBy-0");
  const liveRegion = game.querySelector("#DndLiveRegion-0");
  installTimelineStyles();
  game.id = "hltv-md3-timeline-root";
  game.dataset.hltvMd3Route = "/game/timeline";
  game.setAttribute("aria-label", "Counter-Strike timeline ordering game");
  const shell = createElement("div", "md3tl-shell");
  const header = createElement("header", "md3tl-header");
  const heading = createElement("div", "md3tl-heading");
  heading.append(createElement("h1", "md3tl-title", "Counter-Strike timeline"));
  heading.append(createElement("p", "md3tl-description", description));
  if (logo) appendDataImage(heading, logo, "md3tl-logo", logo.alt || "HLTV Timeline Game");
  header.append(heading);
  const board = createElement("section", "md3tl-board");
  board.setAttribute("aria-label", "Arrange timeline events from oldest to newest");
  const guideline = createElement("div", "md3tl-guideline");
  guideline.append(
    createElement("span", "md3tl-endpoint", guidelineLabels[0] || "Oldest"),
    createElement("span", "md3tl-line"),
    createElement("span", "md3tl-endpoint", guidelineLabels[1] || "Newest")
  );
  sourceList.classList.add("md3tl-card-list");
  sourceList.setAttribute("role", "list");
  cardData.forEach(({ element, image, title }) => {
    const media = createElement("span", "md3tl-media");
    if (image) appendDataImage(media, image, "md3tl-image", image.alt || "Timeline event");
    else media.append(createElement("span", "md3tl-image-placeholder", "CS"));
    const copy = createElement("span", "md3tl-card-copy", title || "Timeline event");
    element.replaceChildren(media, copy);
    element.classList.add("md3tl-card");
    element.setAttribute("role", "listitem");
    element.setAttribute("aria-roledescription", "draggable timeline card");
    element.setAttribute("aria-label", title || "Timeline event");
    if (!element.hasAttribute("tabindex")) element.tabIndex = 0;
  });
  board.append(guideline, sourceList);
  if (describedBy) board.append(describedBy);
  if (liveRegion) board.append(liveRegion);
  const actions = createElement("footer", "md3tl-actions");
  actions.append(sourceCheck);
  if (sourceSignIn) actions.append(sourceSignIn);
  shell.append(header, board, actions);
  game.classList.add("md3tl-root");
  game.replaceChildren(shell);
  columns.classList.add("md3timeline-mounted");
}
export {
  rebuildTimelinePage
};
