import { createCard } from "../../containment/card.js";
import { createElement } from "../../foundation/element.js";
import { mountScorebot } from "./scorebot.js";
import { mountFallbackScoreboard } from "./scoreboard-fallback.js";

export function buildMatchScoreboard(source, updateStats) {
  const sourceBoard = source.querySelector("#scoreboardElement");
  if (!sourceBoard) return null;
  // Keep the actual host and its descendants together. The native client
  // measures .gamelog and updates the map independently of the score table.
  const scorebot = sourceBoard.closest(".scorebot");
  const native = scorebot || sourceBoard.matches("[data-scorebot-id],[data-scorebot-url],[data-live-demo-script]") ||
    sourceBoard.querySelector(".scorebot,.live-demo-minimap,.live-demo-stage,.live-demo-minimap-frame");
  const section = createCard({ className: "md3md-card md3md-live-scoreboard" });
  section.id = "hltv-md3-match-scoreboard";
  const header = createElement("header", "md3md-card-header");
  header.append(createElement("h2", "md3md-card-title", native ? "Live Demo & scoreboard" : "Live scoreboard"));
  section.append(header);
  const context = { source, sourceBoard, section, header, updateStats };
  return native ? mountScorebot(context, scorebot) : mountFallbackScoreboard(context);
}
